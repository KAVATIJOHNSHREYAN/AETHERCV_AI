'use client'

import { useEffect, useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertCircle, CheckCircle2, XCircle, Download, Sparkles, ArrowRight, Users, Plus, X } from "lucide-react"
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ExportSummaryModal, ExportSummaryModalProps } from "@/components/export-summary-modal"
import TimetableClient from "@/components/timetable/timetable-client"

export default function DashboardPage() {
  const router = useRouter()
  const [data, setData] = useState<any>(null)
  const [exportModalConfig, setExportModalConfig] = useState<Partial<ExportSummaryModalProps> | null>(null)

  const [cleanedData, setCleanedData] = useState<any[]>([])
  const [courseWiseData, setCourseWiseData] = useState<any[]>([])
  const [savedAccounts, setSavedAccounts] = useState<
    { id: string; label: string; savedAt: string; data: any }[]
  >([])
  const [activeAccountId, setActiveAccountId] = useState<string>('')

  const ERP_ACCOUNTS_KEY = 'aethercv_erp_saved_accounts_v1'

  const switchAccount = (acc: { id: string; label: string; savedAt: string; data: any }) => {
    try {
      localStorage.setItem('attendanceData', JSON.stringify(acc.data))
      setActiveAccountId(acc.id)
      window.location.reload()
    } catch {
      // ignore
    }
  }

  const removeSavedAccount = (id: string) => {
    const next = savedAccounts.filter((a) => a.id !== id)
    setSavedAccounts(next)
    try {
      localStorage.setItem(ERP_ACCOUNTS_KEY, JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    const storedData = localStorage.getItem('attendanceData')
    if (!storedData) {
      router.push('/login')
      return
    }
    const parsedData = JSON.parse(storedData)
    setData(parsedData)

    // Auto-register this ERP account into the Instagram-style multi-account switcher
    try {
      const detectedId =
        parsedData.username ||
        parsedData.rollNo ||
        parsedData.student_id ||
        parsedData.studentName ||
        `Student-${(parsedData.attendance_data?.length || 0)}`
      const cleanId = String(detectedId).trim()
      const existingRaw = localStorage.getItem(ERP_ACCOUNTS_KEY)
      const existing: { id: string; label: string; savedAt: string; data: any }[] = existingRaw
        ? JSON.parse(existingRaw)
        : []
      const cleanedExisting = existing.filter(
        (a) => a.id !== cleanId && !(cleanId !== 'Student' && a.id === 'Student')
      )
      const updated = [
        { id: cleanId, label: cleanId, savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), data: parsedData },
        ...cleanedExisting,
      ].slice(0, 6)
      localStorage.setItem(ERP_ACCOUNTS_KEY, JSON.stringify(updated))
      setSavedAccounts(updated)
      setActiveAccountId(cleanId)
    } catch {
      // ignore storage errors
    }

    // Process and filter data based on user request
    if (parsedData.attendance_data && parsedData.attendance_data.length > 0) {
      const firstRow = parsedData.attendance_data[0];
      const keys = Object.keys(firstRow);
      
      const codeKey = keys.find(k => /code/i.test(k)) || keys.find(k => k.includes('Code'));
      
      // Improved description key detection
      let descKey = keys.find(k => 
        (/description|title|name|subject|course/i.test(k)) && 
        !/code/i.test(k) && 
        k !== codeKey
      );

      // Fallback
      if (!descKey && keys.length > 2) {
         const candidate = keys[1];
         if (candidate !== codeKey && !/ltps|total|present/i.test(candidate)) {
             descKey = candidate;
         } else if (keys[2] && keys[2] !== codeKey && !/ltps|total|present/i.test(keys[2])) {
             descKey = keys[2];
         }
      }

      const ltpsKey = keys.find(k => /ltps|structure|periods|l-t-p-s/i.test(k));
      const attendedKey =
        keys.find(k => /total\s*attended/i.test(k)) ||
        keys.find(k => /attended|present/i.test(k) && !/conducted|absent|percent|%/i.test(k));
      const conductedKey =
        keys.find(k => /total\s*conducted/i.test(k)) ||
        keys.find(k => /conducted|held/i.test(k) && !/attended|present|absent|percent|%/i.test(k)) ||
        keys.find(k => /total/i.test(k) && !/attended|present|absent|percent|%/i.test(k));
      const tcbrKey = keys.find(k => /tcbr/i.test(k));

      const filtered = parsedData.attendance_data.map((row: any) => ({
        "Course Code": row[codeKey || ''] || '',
        "Course Description": row[descKey || ''] || '',
        "LTPS": row[ltpsKey || ''] || '-',
        "Total Attended": row[attendedKey || ''] || '0',
        "Total Conducted": row[conductedKey || ''] || '0',
        "TCBR": tcbrKey ? (row[tcbrKey] || '0') : '0',
      }));
      
      setCleanedData(filtered);

      // Group by Course Code and Calculate LTPS (matching KL ERP accurately)
      try {
        const groups: { [key: string]: any[] } = {};
        filtered.forEach((item: any) => {
          const code = String(item["Course Code"] || '').trim();
          if (code) {
             if (!groups[code]) groups[code] = [];
             groups[code].push(item);
          }
        });

        const calculatedCourses = Object.keys(groups).map(code => {
          const items = groups[code];
          const description = items[0]["Course Description"];
          
          const components: any = {
            Lecture: { weight: 1.0, attended: 0, conducted: 0 },
            Tutorial: { weight: 1.0, attended: 0, conducted: 0 },
            Practical: { weight: 0.5, attended: 0, conducted: 0 },
            Skilling: { weight: 0.25, attended: 0, conducted: 0 }
          };

          items.forEach((item: any) => {
            const ltpsRaw = String(item["LTPS"] || '').toLowerCase().trim();
            let type = 'Lecture';
            if (ltpsRaw.includes('lecture') || ltpsRaw === 'l' || ltpsRaw.startsWith('l')) type = 'Lecture';
            else if (ltpsRaw.includes('tutorial') || ltpsRaw.includes('theor') || ltpsRaw === 't' || ltpsRaw.startsWith('t')) type = 'Tutorial';
            else if (ltpsRaw.includes('practical') || ltpsRaw === 'p' || ltpsRaw.startsWith('p')) type = 'Practical';
            else if (ltpsRaw.includes('skilling') || ltpsRaw.includes('sk') || ltpsRaw === 's' || ltpsRaw.startsWith('s')) type = 'Skilling';

            const attended = parseFloat(item["Total Attended"]) || 0;
            const conducted = parseFloat(item["Total Conducted"]) || 0;
            const tcbr = parseFloat(item["TCBR"]) || 0;

            if (conducted > 0 && components[type]) {
               // KL ERP includes TCBR (transferred/on-duty credits) in effective attended hours
               const effectiveAttended = Math.min(conducted, attended + tcbr);
               components[type].attended += effectiveAttended;
               components[type].conducted += conducted;
            }
          });

          // Official KL University LTPS Weighted Hours Formula:
          // sum(attended * weight) / sum(conducted * weight) * 100
          let weightedAttended = 0;
          let weightedConducted = 0;
          let totalWeight = 0;
          
          Object.values(components).forEach((comp: any) => {
              if (comp.conducted > 0) {
                  weightedAttended += comp.attended * comp.weight;
                  weightedConducted += comp.conducted * comp.weight;
                  totalWeight += comp.weight;
              }
          });

          const finalPercentage = weightedConducted > 0 ? (weightedAttended / weightedConducted) * 100 : 0;

          return {
            code,
            description,
            components,
            finalPercentage,
            totalWeight
          };
        });

        setCourseWiseData(calculatedCourses);
      } catch (e: any) {
          console.error("Calculation error", e)
      }
    }
  }, [router])

  const getAttendanceStatus = (percentage: number) => {
    if (percentage >= 85) return { label: "Eligible", color: "text-green-600 dark:text-green-400", alert: "success" };
    if (percentage >= 75) return { label: "Conditional Eligibility", color: "text-yellow-600 dark:text-yellow-400", alert: "warning" };
    return { label: "Not Eligible", color: "text-[#818CF8]", alert: "destructive" };
  }

  const openCourseExport = (course: any) => {
    const displayPercentage = Math.ceil(course.finalPercentage);
    const status = getAttendanceStatus(displayPercentage);
    
    const items = Object.entries(course.components)
      .filter(([_, comp]: [string, any]) => comp.conducted > 0)
      .map(([type, comp]: [string, any]) => ({
        label: type,
        attended: comp.attended,
        conducted: comp.conducted,
        weightage: `Weight: ${comp.weight * 100}%`,
        percentage: comp.conducted > 0 ? (comp.attended / comp.conducted) * 100 : 0
      }));

    setExportModalConfig({
      reportTitle: course.description || 'Course Attendance Summary',
      courseCode: course.code,
      overallPercentage: displayPercentage,
      statusLabel: status.label,
      items
    })
  }

  const openAllCoursesExport = () => {
    if (!courseWiseData.length) return
    let totalWeightedAttended = 0
    let totalWeight = 0

    const items = courseWiseData.map(course => {
      const displayPercentage = Math.ceil(course.finalPercentage)
      totalWeightedAttended += (displayPercentage * (course.totalWeight || 1))
      totalWeight += (course.totalWeight || 1)
      return {
        label: `${course.code}: ${course.description}`,
        attended: Math.round(displayPercentage),
        conducted: 100,
        weightage: `Course Weight`,
        percentage: displayPercentage
      }
    })

    const avgPercentage = totalWeight > 0 ? totalWeightedAttended / totalWeight : 0
    const status = getAttendanceStatus(avgPercentage)

    setExportModalConfig({
      reportTitle: 'KL ERP Overall Semester Report',
      reportSubtitle: `Summary across ${courseWiseData.length} registered courses`,
      overallPercentage: avgPercentage,
      statusLabel: status.label,
      items
    })
  }

  if (!data) return <div className="min-h-screen flex items-center justify-center font-poppins text-lg">Loading...</div>

  return (
    <div className="container mx-auto p-8 max-w-5xl min-h-screen">
      {exportModalConfig && (
        <ExportSummaryModal
          isOpen={true}
          onClose={() => setExportModalConfig(null)}
          reportTitle={exportModalConfig.reportTitle || 'ERP Report'}
          reportSubtitle={exportModalConfig.reportSubtitle}
          courseCode={exportModalConfig.courseCode}
          overallPercentage={exportModalConfig.overallPercentage || 0}
          statusLabel={exportModalConfig.statusLabel || 'Eligible'}
          items={exportModalConfig.items || []}
        />
      )}

      {/* Instagram-style Multi-Account ERP Switcher */}
      <div className="mb-6 p-3.5 rounded-2xl bg-[#0C162B]/90 border border-blue-500/20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300 mr-1">
            <Users className="w-4 h-4" /> Switch ERP Account:
          </span>
          {savedAccounts.map((acc) => {
            const isCurrent = acc.id === activeAccountId
            return (
              <div
                key={acc.id}
                className={`inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  isCurrent
                    ? 'bg-gradient-to-r from-[#4D48E6] to-[#2662EB] text-white border-transparent shadow-sm'
                    : 'bg-[#111D34] text-slate-300 border-blue-500/25 hover:border-blue-400'
                }`}
              >
                <button
                  type="button"
                  onClick={() => !isCurrent && switchAccount(acc)}
                  className="flex items-center gap-1.5"
                >
                  <span className={`w-2 h-2 rounded-full ${isCurrent ? 'bg-emerald-300' : 'bg-slate-500'}`} />
                  <span>{acc.label}</span>
                </button>
                {savedAccounts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSavedAccount(acc.id)}
                    className="ml-1 opacity-70 hover:opacity-100"
                    title="Remove saved account"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )
          })}
        </div>

        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#111D34] hover:bg-[#162440] text-sky-300 border border-blue-500/30"
        >
          <Plus className="w-3.5 h-3.5" /> Add Friend / Account
        </Link>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
        <div className="relative">
            <h1 className="text-3xl md:text-4xl font-bold font-poppins text-foreground">Attendance Dashboard</h1>
            <motion.div 
                className="absolute -bottom-2 left-0 h-1.5 bg-gradient-to-r from-[#4D48E6] via-[#2662EB] to-[#1E50DA] rounded-full"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 0.8, ease: "easeOut" }}
            />
        </div>

        <div className="flex items-center gap-3">
          {courseWiseData && courseWiseData.length > 0 && (
            <Button
              onClick={openAllCoursesExport}
              className="font-outfit shadow-md gap-2"
            >
              <Download className="h-4 w-4" />
              <span>Export Full Semester Card</span>
            </Button>
          )}

          <Button onClick={() => {
            localStorage.removeItem('attendanceData')
            router.push('/login')
          }} variant="outline" className="font-outfit hover:bg-[#4D48E6]/20 hover:text-white hover:border-[#4D48E6]/40 transition-all">Logout</Button>
        </div>
      </div>

      {/* Aptitude, Reasoning & Verbal Prep Integration Card */}
      <div className="mb-8">
        <Card className="border border-blue-500/20 bg-gradient-to-r from-blue-500/10 via-purple-500/5 to-transparent backdrop-blur-md shadow-md rounded-2xl overflow-hidden">
          <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold font-poppins text-foreground">Aptitude, Reasoning &amp; Verbal Prep</h3>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                    98 Topics + 42-Day PDF
                  </span>
                </div>
                <p className="text-xs text-muted-foreground font-outfit mt-0.5 max-w-xl">
                  Master Quant, Logical Reasoning &amp; Verbal Ability with 10-second shortcut tricks, unlimited practice, Complex Mode 59s mock tests, and 1-question-per-page Report Card PDFs.
                </p>
              </div>
            </div>
            <Link href="/aptitude-prep" className="shrink-0 w-full md:w-auto">
              <Button className="w-full md:w-auto font-outfit shadow-md gap-2 bg-blue-600 hover:bg-blue-700 text-white">
                <span>Launch Aptitude Prep</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Course-wise Calculated Attendance */}
       {courseWiseData && courseWiseData.length > 0 && (
         <div className="mb-8 grid gap-6 md:grid-cols-2 lg:grid-cols-1">
           {courseWiseData.map((course, index) => {
             const displayPercentage = Math.ceil(course.finalPercentage);
             const status = getAttendanceStatus(displayPercentage);
             return (
               <Card key={index} className={`border-l-4 ${displayPercentage >= 85 ? 'border-l-green-500' : displayPercentage >= 75 ? 'border-l-yellow-500' : 'border-l-[#4D48E6]'} shadow-sm hover:shadow-md transition-shadow`}>
                 <CardHeader className="pb-2">
                   <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <CardTitle className="text-xl font-bold font-poppins text-foreground/90">{course.description}</CardTitle>
                      <p className="text-sm font-outfit text-muted-foreground">{course.code}</p>
                    </div>
                    <div className="flex items-center gap-4">
                       <div className="text-right">
                         <span className={`text-3xl font-bold font-outfit ${status.color}`}>
                           {displayPercentage}%
                         </span>
                         <p className={`text-xs font-medium font-outfit mt-1 ${status.color}`}>
                           {status.label}
                         </p>
                       </div>

                       <Button
                        onClick={() => openCourseExport(course)}
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground hover:text-blue-500 font-outfit gap-1 text-xs"
                       >
                         <Download className="h-3.5 w-3.5" />
                         <span>Card</span>
                       </Button>
                     </div>
                   </div>
                 </CardHeader>
                 <CardContent>
                   <div className="grid grid-cols-2 gap-6 mt-2">
                      {/* Component Breakdown */}
                      <div className="col-span-2 sm:col-span-1">
                         <h4 className="text-sm font-semibold mb-3 font-poppins text-foreground/80">Components</h4>
                         <div className="space-y-2">
                           {Object.entries(course.components).map(([key, val]: [string, any]) => (
                               val.conducted > 0 && (
                                   <div key={key} className="flex justify-between text-sm font-outfit items-center p-1">
                                       <span className="text-muted-foreground">{key} <span className="text-xs opacity-60 ml-1">(Weightage: {val.weight * 100}%)</span></span>
                                       <span className="font-medium font-mono">
                                           {val.attended}/{val.conducted} ({((val.attended/val.conducted)*100).toFixed(0)}%)
                                       </span>
                                   </div>
                               )
                           ))}
                         </div>
                      </div>

                      {/* Projections (Detailed for each course) */}
                      <div className="col-span-2 sm:col-span-1 sm:border-l border-foreground/10 sm:pl-6 pt-4 sm:pt-0">
                         <h4 className="text-sm font-semibold mb-3 font-poppins text-foreground/80">Projections</h4>
                         {(() => {
                           // Generic predict function
                           const predict = (targetType: string, addedAttended: number, addedMissed: number) => {
                                const comp = course.components;
                                let wSum = 0;
                                let tWeight = 0;

                                ['Lecture', 'Tutorial', 'Practical', 'Skilling'].forEach(key => {
                                    const c = comp[key];
                                    if (c.conducted > 0) {
                                        let att = c.attended;
                                        let cond = c.conducted;
                                        
                                        if (key === targetType) {
                                            att += addedAttended;
                                            cond += (addedAttended + addedMissed);
                                        }

                                        if (cond > 0) {
                                            wSum += (att / cond) * c.weight;
                                            tWeight += c.weight;
                                        }
                                    }
                                });
                                
                                return (tWeight > 0) ? (wSum / tWeight) * 100 : 0;
                           };
                           
                           const activeComponents = ['Lecture', 'Tutorial', 'Practical', 'Skilling'].filter(key => course.components[key].conducted > 0);

                           if (activeComponents.length === 0) return <span className="text-xs text-muted-foreground">No active components</span>;

                           const bunkSuggestions: React.ReactNode[] = [];
                           const attendSuggestions: React.ReactNode[] = [];

                           activeComponents.forEach(type => {
                               // 75% Check
                               if (displayPercentage >= 75) {
                                   let bunkable = 0;
                                   while (Math.ceil(predict(type, 0, bunkable + 1)) >= 75 && bunkable < 200) bunkable++;
                                   if (bunkable > 0) {
                                        const newAttended = course.components[type].attended;
                                        const newConducted = course.components[type].conducted + bunkable;
                                        bunkSuggestions.push(
                                           <div key={`${type}-75-bunk`} className="text-green-600 flex gap-2 items-center text-xs justify-between">
                                               <span><strong>{bunkable > 50 ? '>50' : bunkable}</strong> {type} <span className="text-muted-foreground text-[10px]">(maintain 75% overall)</span></span>
                                               <span className="opacity-70 text-[10px]">({newAttended}/{newConducted})</span>
                                           </div>
                                        );
                                   }
                               } else {
                                   let needed = 0;
                                   while (Math.ceil(predict(type, needed + 1, 0)) < 75 && needed < 200) needed++;
                                   if (Math.ceil(predict(type, needed, 0)) < 75) needed++;
                                   
                                   const newAttended = course.components[type].attended + needed;
                                   const newConducted = course.components[type].conducted + needed;
                                   
                                   attendSuggestions.push(
                                       <div key={`${type}-75-need`} className="text-yellow-600 flex gap-2 items-center text-xs justify-between">
                                           <span><strong>{needed > 50 ? '>50' : needed}</strong> {type} <span className="text-muted-foreground text-[10px]">(reach 75% overall)</span></span>
                                           <span className="opacity-70 text-[10px]">({newAttended}/{newConducted})</span>
                                       </div>
                                   );
                               }

                               // 85% Check
                               if (displayPercentage >= 85) {
                                   let bunkable = 0;
                                   while (Math.ceil(predict(type, 0, bunkable + 1)) >= 85 && bunkable < 200) bunkable++;
                                   if (bunkable > 0) {
                                        const newAttended = course.components[type].attended;
                                        const newConducted = course.components[type].conducted + bunkable;
                                        bunkSuggestions.push(
                                           <div key={`${type}-85-bunk`} className="text-green-600 flex gap-2 items-center text-xs justify-between">
                                               <span><strong>{bunkable > 50 ? '>50' : bunkable}</strong> {type} <span className="text-muted-foreground text-[10px]">(maintain 85% overall)</span></span>
                                               <span className="opacity-70 text-[10px]">({newAttended}/{newConducted})</span>
                                           </div>
                                        );
                                   }
                               } else {
                                   let needed = 0;
                                   while (Math.ceil(predict(type, needed + 1, 0)) < 85 && needed < 200) needed++;
                                   if (Math.ceil(predict(type, needed, 0)) < 85) needed++;
                                   
                                   const newAttended = course.components[type].attended + needed;
                                   const newConducted = course.components[type].conducted + needed;
                                   
                                   attendSuggestions.push(
                                       <div key={`${type}-85-need`} className="text-blue-600 flex gap-2 items-center text-xs justify-between">
                                           <span><strong>{needed > 50 ? '>50' : needed}</strong> {type} <span className="text-muted-foreground text-[10px]">(reach 85% overall)</span></span>
                                           <span className="opacity-70 text-[10px]">({newAttended}/{newConducted})</span>
                                       </div>
                                   );
                               }
                           });

                           return (
                               <div className="space-y-4">
                                   {bunkSuggestions.length > 0 && (
                                       <div>
                                            <h5 className="text-[10px] font-bold text-green-700 dark:text-green-400 uppercase tracking-wider mb-2 border-b pb-1">
                                                Safe to Skip <span className="text-muted-foreground font-normal normal-case ml-1">(Any 1)</span>
                                            </h5>
                                            <div className="space-y-1 pl-1">
                                                {bunkSuggestions}
                                            </div>
                                       </div>
                                   )}
                                   
                                   {attendSuggestions.length > 0 && (
                                       <div>
                                            <h5 className="text-[10px] font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider mb-2 border-b pb-1">
                                                Need to Attend <span className="text-muted-foreground font-normal normal-case ml-1">(Any 1)</span>
                                            </h5>
                                            <div className="space-y-1 pl-1">
                                                {attendSuggestions}
                                            </div>
                                       </div>
                                   )}
                                   
                                   {bunkSuggestions.length === 0 && attendSuggestions.length === 0 && (
                                       <span className="text-xs text-muted-foreground">Maintained exactly on target.</span>
                                   )}
                               </div>
                           );
                       })()}
                    </div>
                 </div>
               </CardContent>
             </Card>
             )
           })}
         </div>
       )}

      {/* Embedded Weekly & Day Timetable directly at the bottom of ERP Dashboard */}
      <TimetableClient embedded />
    </div>
  )
}
