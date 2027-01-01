"use client";

import { Loader2, TrashIcon } from "lucide-react";
import * as React from "react";

import { Button } from "@/registry/bases/radix/ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "@/registry/bases/radix/ui/responsive-dialog";

export default function ResponsiveDialogConfirmDemo() {
  const [open, setOpen] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const onDelete = React.useCallback(() => {
    if (isDeleting) return;
    setIsDeleting(true);
    setTimeout(() => {
      setIsDeleting(false);
      setOpen(false);
    }, 1000);
  }, [isDeleting]);

  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild>
        <Button variant="destructive">
          <TrashIcon />
          Delete Project
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Delete project?</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            This will permanently delete &quot;My Awesome Project&quot; and all
            of its data. This action cannot be undone.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </ResponsiveDialogClose>
          <Button
            variant="destructive"
            onClick={onDelete}
            aria-disabled={isDeleting}
            className="aria-disabled:opacity-50"
          >
            {isDeleting && <Loader2 className="size-4 animate-spin" />}
            Delete
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
