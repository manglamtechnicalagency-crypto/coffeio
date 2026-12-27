'use client'
import * as React from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import {cn} from '@/lib/utils'

// shadcn/ui Tabs using Radix's roving focus and tab panel semantics.
function Tabs({className,...props}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn('flex flex-col gap-6',className)} {...props}/>
}
function TabsList({className,...props}: React.ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List data-slot="tabs-list" className={cn('flex flex-wrap gap-2',className)} {...props}/>
}
function TabsTrigger({className,...props}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return <TabsPrimitive.Trigger data-slot="tabs-trigger" className={cn('rounded-full border border-ink/60 px-4 min-h-11 text-sm font-semibold whitespace-nowrap data-[state=active]:bg-ink data-[state=active]:text-paper hover:border-ink focus-visible:outline-ink',className)} {...props}/>
}
function TabsContent({className,...props}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content data-slot="tabs-content" className={cn('flex-1',className)} {...props}/>
}
export {Tabs,TabsList,TabsTrigger,TabsContent}
