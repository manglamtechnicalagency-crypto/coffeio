import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

// shadcn/ui Button, with the café's own visual variants.
const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2.5 rounded-full font-semibold text-sm whitespace-nowrap transition-colors disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-4 [&_svg]:size-4',
  {variants: {
    variant: {
      default: 'bg-ink text-paper hover:bg-[#633529] focus-visible:outline-ink',
      outline: 'border border-current hover:bg-ink hover:text-paper',
      light: 'bg-paper text-ink hover:bg-sky focus-visible:outline-paper',
      ghost: 'hover:underline underline-offset-4',
    },
    size: {default: 'min-h-12 px-6', icon: 'size-11', small: 'min-h-11 px-5'},
  }, defaultVariants: {variant:'default',size:'default'}}
)
function Button({className, variant, size, asChild, ...props}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & {asChild?:boolean}) {
  const Comp=asChild?Slot:'button'
  return <Comp data-slot="button" className={cn(buttonVariants({variant, size}),className)} {...props}/>
}
export {Button,buttonVariants}
