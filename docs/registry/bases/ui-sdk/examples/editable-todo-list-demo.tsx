"use client";

import { cn } from "cn";
import { Edit, Trash2 } from "lucide-react";
import * as React from "react";

import { Button } from "@/registry/bases/ui-sdk/ui/button";
import { Checkbox } from "@/registry/bases/ui-sdk/ui/checkbox";
import {
  Editable,
  EditableArea,
  EditableInput,
  EditablePreview,
  EditableTrigger,
} from "@/registry/bases/ui-sdk/ui/editable";

interface Todo {
  id: string;
  text: string;
  completed: boolean;
}

export default function EditableTodoListDemo() {
  const [todos, setTodos] = React.useState<Todo[]>([
    { id: "1", text: "Ollie", completed: false },
    { id: "2", text: "Kickflip", completed: false },
    { id: "3", text: "360 flip", completed: false },
    { id: "4", text: "540 flip", completed: false },
  ]);

  const onDeleteTodo = React.useCallback((id: string) => {
    setTodos((prev) => prev.filter((todo) => todo.id !== id));
  }, []);

  const onToggleTodo = React.useCallback((id: string) => {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo,
      ),
    );
  }, []);

  const onUpdateTodo = React.useCallback((id: string, newText: string) => {
    setTodos((prev) =>
      prev.map((todo) => (todo.id === id ? { ...todo, text: newText } : todo)),
    );
  }, []);

  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      <span className="text-lg font-semibold">Tricks to learn</span>
      {todos.map((todo) => (
        <div
          key={todo.id}
          className="flex items-center gap-2 rounded-lg border bg-card px-4 py-2"
        >
          <Checkbox
            aria-label={`Complete ${todo.text}`}
            checked={todo.completed}
            onCheckedChange={() => onToggleTodo(todo.id)}
          />
          <Editable
            key={todo.id}
            defaultValue={todo.text}
            onSubmit={(value) => onUpdateTodo(todo.id, value)}
            className="flex flex-1 flex-row items-center gap-1.5"
          >
            <EditableArea className="flex-1">
              <EditablePreview
                className={cn("w-full px-1.5 py-1", {
                  "text-muted-foreground line-through": todo.completed,
                })}
              />
              <EditableInput className="px-1.5 py-1" />
            </EditableArea>
            <EditableTrigger
              aria-label={`Edit ${todo.text}`}
              render={<Button variant="ghost" size="icon" className="size-7" />}
            >
              <Edit />
            </EditableTrigger>
          </Editable>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-destructive"
            aria-label={`Delete ${todo.text}`}
            onClick={() => onDeleteTodo(todo.id)}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
    </div>
  );
}
