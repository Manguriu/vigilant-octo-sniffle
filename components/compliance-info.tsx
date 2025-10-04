"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import type { HOSCompliance } from "@/lib/types"
import { Clock, AlertTriangle, CheckCircle2, Shield } from "lucide-react"

interface ComplianceInfoProps {
  compliance: HOSCompliance
}

export function ComplianceInfo({ compliance }: ComplianceInfoProps) {
  const driveTimeUsed = 11 - compliance.remainingDriveTime
  const driveTimePercentage = (driveTimeUsed / 11) * 100

  const onDutyTimeUsed = 14 - compliance.remainingOnDutyTime
  const onDutyPercentage = (onDutyTimeUsed / 14) * 100

  const cycleTimeUsed = 70 - compliance.remainingCycleTime
  const cyclePercentage = (cycleTimeUsed / 70) * 100

  return (
    <div className="space-y-4">
      <Card className="border-2 border-primary/20 shadow-lg">
        <CardHeader className="bg-gradient-to-r from-primary/5 to-emerald-500/5">
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            HOS Compliance
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          {compliance.violations.length > 0 ? (
            <Alert variant="destructive" className="border-2">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <div className="font-semibold mb-1">Compliance Violations:</div>
                <ul className="list-disc list-inside space-y-1">
                  {compliance.violations.map((violation, index) => (
                    <li key={index} className="text-sm">
                      {violation}
                    </li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          ) : (
            <Alert className="border-2 border-primary bg-primary/5">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <AlertDescription className="text-primary font-medium">
                Daily log is compliant with HOS regulations
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            {/* Daily Drive Time */}
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-lg border border-emerald-200 dark:border-emerald-800">
              <div className="flex justify-between text-sm mb-2">
                <span className="font-semibold text-emerald-900 dark:text-emerald-100">Daily Drive Time</span>
                <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                  {driveTimeUsed.toFixed(1)} / 11 hrs
                </span>
              </div>
              <Progress value={driveTimePercentage} className="h-3 bg-emerald-100 dark:bg-emerald-900" />
              <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-2 font-medium">
                {compliance.remainingDriveTime.toFixed(1)} hrs remaining
              </p>
            </div>

            {/* Daily On-Duty Time */}
            <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg border border-amber-200 dark:border-amber-800">
              <div className="flex justify-between text-sm mb-2">
                <span className="font-semibold text-amber-900 dark:text-amber-100">Daily On-Duty Time</span>
                <span className="text-amber-700 dark:text-amber-300 font-bold">
                  {onDutyTimeUsed.toFixed(1)} / 14 hrs
                </span>
              </div>
              <Progress value={onDutyPercentage} className="h-3 bg-amber-100 dark:bg-amber-900" />
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 font-medium">
                {compliance.remainingOnDutyTime.toFixed(1)} hrs remaining
              </p>
            </div>

            {/* 8-Day Cycle */}
            <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex justify-between text-sm mb-2">
                <span className="font-semibold text-blue-900 dark:text-blue-100">8-Day Cycle</span>
                <span className="text-blue-700 dark:text-blue-300 font-bold">{cycleTimeUsed.toFixed(1)} / 70 hrs</span>
              </div>
              <Progress value={cyclePercentage} className="h-3 bg-blue-100 dark:bg-blue-900" />
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-2 font-medium">
                {compliance.remainingCycleTime.toFixed(1)} hrs remaining
              </p>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t-2 space-y-2 text-xs text-muted-foreground bg-muted/30 p-3 rounded-lg">
            <p className="font-semibold text-foreground flex items-center gap-2">
              <Clock className="h-3 w-3" />
              HOS Rules:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>11-hour driving limit after 10 consecutive hours off duty</li>
              <li>14-hour on-duty limit (driving + on-duty time)</li>
              <li>30-minute break required after 8 hours of driving</li>
              <li>70-hour limit over 8 consecutive days</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
