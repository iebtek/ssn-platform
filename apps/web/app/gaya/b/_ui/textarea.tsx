import * as React from 'react';

import { cn } from '@ssn/ui/utils';

function Textarea({ className, placeholder, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot='textarea'
      className={cn(
        'rupa-isian flex field-sizing-content min-h-[92px] w-full bg-transparent px-[11px] py-[9px] placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50',
        className
      )}
      placeholder={placeholder ?? 'Contoh: Tambahkan keterangan singkat…'}
      {...props}
    />
  );
}

export { Textarea };
