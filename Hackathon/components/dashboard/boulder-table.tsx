"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { Boulder } from "@/lib/types"

interface BoulderTableProps {
  boulders: Boulder[]
}

export function BoulderTable({ boulders }: BoulderTableProps) {
  if (boulders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card p-6">
        <p className="text-xs text-muted-foreground">
          No significant circular features found.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="border-b border-border p-3">
        <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Boulder Detections ({boulders.length})
        </h3>
      </div>
      <ScrollArea className="h-48">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="h-8 text-[10px] font-medium uppercase tracking-wider">
                ID
              </TableHead>
              <TableHead className="h-8 text-[10px] font-medium uppercase tracking-wider">
                X
              </TableHead>
              <TableHead className="h-8 text-[10px] font-medium uppercase tracking-wider">
                Y
              </TableHead>
              <TableHead className="h-8 text-right text-[10px] font-medium uppercase tracking-wider">
                Diameter
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {boulders.map((boulder) => (
              <TableRow key={boulder.id} className="border-border">
                <TableCell className="py-1.5 font-mono text-xs">
                  #{boulder.id}
                </TableCell>
                <TableCell className="py-1.5 font-mono text-xs">
                  {boulder.x}
                </TableCell>
                <TableCell className="py-1.5 font-mono text-xs">
                  {boulder.y}
                </TableCell>
                <TableCell className="py-1.5 text-right font-mono text-xs">
                  {boulder.diameter}px
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ScrollArea>
    </div>
  )
}
