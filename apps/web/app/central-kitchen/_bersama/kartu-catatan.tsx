import { useId, type ComponentProps } from "react";
import { Card } from "../../gaya/b/_ui/card";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Textarea } from "../../gaya/b/_ui/textarea";

export const latarIsian = "bg-background dark:bg-background";
export const kartuIsian = "bg-sidebar p-4 md:p-6";

export function KartuCatatan({
  judul = "Catatan",
  bacaSaja,
  ...props
}: ComponentProps<typeof Textarea> & { judul?: string; bacaSaja?: boolean }) {
  const id = useId();
  return (
    <Card className={kartuIsian}>
      <Field>
        <FieldLabel htmlFor={id} className="text-base font-semibold">{judul}</FieldLabel>
        <Textarea {...props} id={id} rows={4} disabled={bacaSaja || props.disabled}
          className={latarIsian + " min-h-24 " + (props.className ?? "")} />
      </Field>
    </Card>
  );
}
