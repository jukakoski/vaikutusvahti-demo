'use client'
// shadcn/ui Tabs (MIT), adapted from the Radix registry to local styles.
import * as React from 'react'
import * as Primitive from '@radix-ui/react-tabs'
export const Tabs = Primitive.Root
export function TabsList(props: React.ComponentProps<typeof Primitive.List>) {
  return <Primitive.List data-slot="tabs-list" {...props} />
}
export function TabsTrigger(props: React.ComponentProps<typeof Primitive.Trigger>) {
  return <Primitive.Trigger data-slot="tabs-trigger" {...props} />
}
export function TabsContent(props: React.ComponentProps<typeof Primitive.Content>) {
  return <Primitive.Content data-slot="tabs-content" {...props} />
}
