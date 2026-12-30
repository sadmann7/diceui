"use client";

import * as React from "react";

import { Button } from "@/registry/bases/radix/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/bases/radix/ui/dialog";
import {
  Editable,
  EditableArea,
  EditableCancel,
  EditableInput,
  EditableLabel,
  EditablePreview,
  EditableSubmit,
  EditableToolbar,
  EditableTrigger,
} from "@/registry/bases/radix/ui/editable";

export default function EditableDialogDemo() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Edit profile</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>
            Click the field below to edit it in place. Press Escape to cancel
            editing without closing the dialog.
          </DialogDescription>
        </DialogHeader>
        <Editable defaultValue="Rodney Mullen" placeholder="Enter your name">
          <EditableLabel>Display name</EditableLabel>
          <div className="flex items-start gap-2">
            <EditableArea className="flex-1">
              <EditablePreview />
              <EditableInput />
            </EditableArea>
            <EditableTrigger asChild>
              <Button type="button" variant="outline" size="sm">
                Edit
              </Button>
            </EditableTrigger>
            <EditableToolbar className="empty:hidden">
              <EditableSubmit asChild>
                <Button type="button" size="sm">
                  Save
                </Button>
              </EditableSubmit>
              <EditableCancel asChild>
                <Button type="button" variant="outline" size="sm">
                  Cancel
                </Button>
              </EditableCancel>
            </EditableToolbar>
          </div>
        </Editable>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Close</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
