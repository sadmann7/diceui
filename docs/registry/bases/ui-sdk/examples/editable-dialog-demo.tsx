"use client";

import * as React from "react";

import { Button } from "@/registry/bases/ui-sdk/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/bases/ui-sdk/ui/dialog";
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
} from "@/registry/bases/ui-sdk/ui/editable";

export default function EditableDialogDemo() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>
        Edit profile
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
            <EditableTrigger
              render={<Button type="button" variant="outline" size="sm" />}
            >
              Edit
            </EditableTrigger>
            <EditableToolbar className="empty:hidden">
              <EditableSubmit render={<Button type="button" size="sm" />}>
                Save
              </EditableSubmit>
              <EditableCancel
                render={<Button type="button" variant="outline" size="sm" />}
              >
                Cancel
              </EditableCancel>
            </EditableToolbar>
          </div>
        </Editable>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Close</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
