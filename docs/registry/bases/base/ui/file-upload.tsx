"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { clamp } from "@base-ui/utils/clamp";
import { NOOP } from "@base-ui/utils/empty";
import { contains } from "@base-ui/utils/shadowDom";
import { ReactStore, useStore } from "@base-ui/utils/store";
import { useAnimationFrame } from "@base-ui/utils/useAnimationFrame";
import { useIsoLayoutEffect } from "@base-ui/utils/useIsoLayoutEffect";
import { useTimeout } from "@base-ui/utils/useTimeout";
import { useValueAsRef } from "@base-ui/utils/useValueAsRef";
import { cn } from "cn";
import * as React from "react";

import { useDirection } from "@/registry/bases/base/ui/direction";
import { IconPlaceholder } from "@/registry/icons/icon-placeholder";

const ROOT_NAME = "FileUpload";
const DROPZONE_NAME = "FileUploadDropzone";
const TRIGGER_NAME = "FileUploadTrigger";
const LIST_NAME = "FileUploadList";
const ITEM_NAME = "FileUploadItem";
const ITEM_PREVIEW_NAME = "FileUploadItemPreview";
const ITEM_METADATA_NAME = "FileUploadItemMetadata";
const ITEM_PROGRESS_NAME = "FileUploadItemProgress";
const ITEM_DELETE_NAME = "FileUploadItemDelete";
const CLEAR_NAME = "FileUploadClear";

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${sizes[i]}`;
}

function getFileIcon(file: File) {
  const type = file.type;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (type.startsWith("video/")) {
    return (
      <IconPlaceholder
        lucide="FileVideoIcon"
        tabler="IconMovie"
        hugeicons="Video01Icon"
        phosphor="FileVideoIcon"
        remixicon="RiVideoLine"
      />
    );
  }

  if (type.startsWith("audio/")) {
    return (
      <IconPlaceholder
        lucide="FileAudioIcon"
        tabler="IconFileMusic"
        hugeicons="FileMusicIcon"
        phosphor="FileAudioIcon"
        remixicon="RiFileMusicLine"
      />
    );
  }

  if (
    type.startsWith("text/") ||
    ["txt", "md", "rtf", "pdf"].includes(extension)
  ) {
    return (
      <IconPlaceholder
        lucide="FileTextIcon"
        tabler="IconFileText"
        hugeicons="File02Icon"
        phosphor="FileTextIcon"
        remixicon="RiFileTextLine"
      />
    );
  }

  if (
    [
      "html",
      "css",
      "js",
      "jsx",
      "ts",
      "tsx",
      "json",
      "xml",
      "php",
      "py",
      "rb",
      "java",
      "c",
      "cpp",
      "cs",
    ].includes(extension)
  ) {
    return (
      <IconPlaceholder
        lucide="FileCodeIcon"
        tabler="IconFileCode"
        hugeicons="FileScriptIcon"
        phosphor="FileCodeIcon"
        remixicon="RiFileCodeLine"
      />
    );
  }

  if (["zip", "rar", "7z", "tar", "gz", "bz2"].includes(extension)) {
    return (
      <IconPlaceholder
        lucide="FileArchiveIcon"
        tabler="IconFileZip"
        hugeicons="FileZipIcon"
        phosphor="FileZipIcon"
        remixicon="RiFileZipLine"
      />
    );
  }

  if (
    ["exe", "msi", "app", "apk", "deb", "rpm"].includes(extension) ||
    type.startsWith("application/")
  ) {
    return (
      <IconPlaceholder
        lucide="FileCogIcon"
        tabler="IconFileSettings"
        hugeicons="FileSettingIcon"
        phosphor="FileDashedIcon"
        remixicon="RiFileSettingsLine"
      />
    );
  }

  return (
    <IconPlaceholder
      lucide="FileIcon"
      tabler="IconFile"
      hugeicons="File01Icon"
      phosphor="FileIcon"
      remixicon="RiFileLine"
    />
  );
}

type Direction = "ltr" | "rtl";

interface FileState {
  file: File;
  progress: number;
  error?: string;
  status: "idle" | "uploading" | "error" | "success";
}

interface FileUploadState {
  files: Map<File, FileState>;
  dragOver: boolean;
  invalid: boolean;
}

interface FileUploadStoreContext {
  isValueControlled: boolean;
  onValueChange: (files: File[]) => void;
}

const selectors = {
  dragOver: (state: FileUploadState) => state.dragOver,
  invalid: (state: FileUploadState) => state.invalid,
  fileCount: (state: FileUploadState) => state.files.size,
  fileState: (state: FileUploadState, file: File) => state.files.get(file),
  fileIndex: (state: FileUploadState, file: File) =>
    Array.from(state.files.keys()).indexOf(file) + 1,
};

function getFileStates(
  files: File[],
  previousFiles: Map<File, FileState>,
  urlCache: WeakMap<File, string>,
) {
  const nextFiles = new Map<File, FileState>();
  for (const file of files) {
    nextFiles.set(
      file,
      previousFiles.get(file) ?? { file, progress: 0, status: "idle" },
    );
  }

  for (const file of previousFiles.keys()) {
    if (nextFiles.has(file)) continue;
    const cachedUrl = urlCache.get(file);
    if (cachedUrl) {
      URL.revokeObjectURL(cachedUrl);
      urlCache.delete(file);
    }
  }

  return nextFiles;
}

type FileUploadStore = ReturnType<typeof createFileUploadStore>;

function createFileUploadStore(
  state: FileUploadState,
  urlCache: WeakMap<File, string>,
) {
  const store = new ReactStore<
    FileUploadState,
    FileUploadStoreContext,
    typeof selectors
  >(state, { isValueControlled: false, onValueChange: NOOP }, selectors);

  function setContext(context: Partial<FileUploadStoreContext>) {
    Object.assign(store.context, context);
  }

  function setFiles(files: File[]) {
    store.set("files", getFileStates(files, store.state.files, urlCache));
  }

  function commitFiles(files: File[]) {
    store.context.onValueChange(files);
    if (!store.context.isValueControlled) setFiles(files);
  }

  function updateFileState(file: File, changes: Partial<FileState>) {
    const fileState = store.state.files.get(file);
    if (!fileState) return;

    const files = new Map(store.state.files);
    files.set(file, { ...fileState, ...changes });
    store.set("files", files);
  }

  return Object.assign(store, {
    setContext,
    setFiles,
    commitFiles,
    updateFileState,
  });
}

const StoreContext = React.createContext<FileUploadStore | null>(null);

function useStoreContext(consumerName: string) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

const selectionCache = new WeakMap<
  (state: FileUploadState) => unknown,
  WeakMap<FileUploadState, { value: unknown }>
>();

function selectCached<T>(
  state: FileUploadState,
  selector: (state: FileUploadState) => T,
) {
  let cache = selectionCache.get(selector);
  if (!cache) {
    cache = new WeakMap();
    selectionCache.set(selector, cache);
  }

  const cached = cache.get(state);
  if (cached) return cached.value as T;

  const value = selector(state);
  cache.set(state, { value });
  return value;
}

function useFileUpload<T>(selector: (state: FileUploadState) => T): T {
  const store = useStoreContext("useFileUpload");
  return useStore(store, selectCached<T>, selector);
}

interface FileUploadContextValue {
  inputId: string;
  dropzoneId: string;
  listId: string;
  labelId: string;
  disabled: boolean;
  dir: Direction;
  inputRef: React.RefObject<HTMLInputElement | null>;
  urlCache: WeakMap<File, string>;
}

const FileUploadContext = React.createContext<FileUploadContextValue | null>(
  null,
);

function useFileUploadContext(consumerName: string) {
  const context = React.useContext(FileUploadContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

interface FileUploadProps extends Omit<
  React.ComponentProps<"div"> & useRender.ComponentProps<"div">,
  "defaultValue" | "onChange"
> {
  value?: File[];
  defaultValue?: File[];
  onValueChange?: (files: File[]) => void;
  onAccept?: (files: File[]) => void;
  onFileAccept?: (file: File) => void;
  onFileReject?: (file: File, message: string) => void;
  onFileValidate?: (file: File) => string | null | undefined;
  onUpload?: (
    files: File[],
    options: {
      onProgress: (file: File, progress: number) => void;
      onSuccess: (file: File) => void;
      onError: (file: File, error: Error) => void;
    },
  ) => Promise<void> | void;
  accept?: string;
  maxFiles?: number;
  maxSize?: number;
  dir?: Direction;
  label?: string;
  name?: string;
  disabled?: boolean;
  invalid?: boolean;
  multiple?: boolean;
  required?: boolean;
}

function FileUpload({
  value,
  defaultValue,
  onValueChange,
  onAccept,
  onFileAccept,
  onFileReject,
  onFileValidate,
  onUpload,
  accept,
  maxFiles,
  maxSize,
  dir: dirProp,
  label,
  name,
  render,
  disabled = false,
  invalid = false,
  multiple = false,
  required = false,
  children,
  className,
  "aria-label": ariaLabel,
  ...props
}: FileUploadProps) {
  const inputId = React.useId();
  const dropzoneId = React.useId();
  const listId = React.useId();
  const labelId = React.useId();

  const contextDir = useDirection();
  const dir = dirProp ?? contextDir;
  const [urlCache] = React.useState(() => new WeakMap<File, string>());
  const inputRef = React.useRef<HTMLInputElement>(null);

  const [store] = React.useState(() =>
    createFileUploadStore(
      {
        files: getFileStates(value ?? defaultValue ?? [], new Map(), urlCache),
        dragOver: false,
        invalid,
      },
      urlCache,
    ),
  );

  const isValueControlled = value !== undefined;

  useIsoLayoutEffect(() => {
    store.setContext({
      isValueControlled,
      onValueChange: onValueChange ?? NOOP,
    });
  });

  useIsoLayoutEffect(() => {
    if (value === undefined) return;
    store.setFiles(value);
  }, [store, value]);

  useIsoLayoutEffect(() => {
    store.set("invalid", invalid);
  }, [store, invalid]);

  const propsRef = useValueAsRef({
    onAccept,
    onFileAccept,
    onFileReject,
    onFileValidate,
    onUpload,
  });

  const acceptTypes = React.useMemo(
    () => accept?.split(",").map((t) => t.trim()) ?? null,
    [accept],
  );

  const progressFrame = useAnimationFrame();
  const invalidTimeout = useTimeout();
  const resetTimeout = useTimeout();

  const [pendingProgress] = React.useState(() => new Map<File, number>());

  const [onProgress] = React.useState(() => (file: File, progress: number) => {
    pendingProgress.set(file, progress);
    if (progressFrame.currentId !== null) return;
    progressFrame.request(() => {
      for (const [pendingFile, pendingValue] of pendingProgress) {
        store.updateFileState(pendingFile, {
          progress: clamp(pendingValue, 0, 100),
          status: "uploading",
        });
      }
      pendingProgress.clear();
    });
  });

  React.useEffect(() => {
    return () => {
      for (const file of store.state.files.keys()) {
        const cachedUrl = urlCache.get(file);
        if (cachedUrl) {
          URL.revokeObjectURL(cachedUrl);
        }
      }
    };
  }, [store, urlCache]);

  const onFilesUpload = React.useCallback(
    async (files: File[]) => {
      try {
        for (const file of files) {
          store.updateFileState(file, { progress: 0, status: "uploading" });
        }

        if (propsRef.current.onUpload) {
          await propsRef.current.onUpload(files, {
            onProgress,
            onSuccess: (file) => {
              pendingProgress.delete(file);
              store.updateFileState(file, {
                progress: 100,
                status: "success",
              });
            },
            onError: (file, error) => {
              pendingProgress.delete(file);
              store.updateFileState(file, {
                error: error.message ?? "Upload failed",
                status: "error",
              });
            },
          });
        } else {
          for (const file of files) {
            store.updateFileState(file, { progress: 100, status: "success" });
          }
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Upload failed";
        for (const file of files) {
          pendingProgress.delete(file);
          store.updateFileState(file, {
            error: errorMessage,
            status: "error",
          });
        }
      }
    },
    [store, propsRef, onProgress, pendingProgress],
  );

  const onFilesChange = React.useCallback(
    (originalFiles: File[]) => {
      if (disabled) return;

      let filesToProcess = [...originalFiles];
      let invalid = false;

      if (maxFiles) {
        const currentCount = store.state.files.size;
        const remainingSlotCount = Math.max(0, maxFiles - currentCount);

        if (remainingSlotCount < filesToProcess.length) {
          const rejectedFiles = filesToProcess.slice(remainingSlotCount);
          invalid = true;

          filesToProcess = filesToProcess.slice(0, remainingSlotCount);

          for (const file of rejectedFiles) {
            let rejectionMessage = `Maximum ${maxFiles} files allowed`;

            if (propsRef.current.onFileValidate) {
              const validationMessage = propsRef.current.onFileValidate(file);
              if (validationMessage) {
                rejectionMessage = validationMessage;
              }
            }

            propsRef.current.onFileReject?.(file, rejectionMessage);
          }
        }
      }

      const acceptedFiles: File[] = [];
      const rejectedFiles: { file: File; message: string }[] = [];

      for (const file of filesToProcess) {
        let rejected = false;
        let rejectionMessage = "";

        if (propsRef.current.onFileValidate) {
          const validationMessage = propsRef.current.onFileValidate(file);
          if (validationMessage) {
            rejectionMessage = validationMessage;
            propsRef.current.onFileReject?.(file, rejectionMessage);
            rejected = true;
            invalid = true;
            continue;
          }
        }

        if (acceptTypes) {
          const fileType = file.type;
          const fileExtension = `.${file.name.split(".").pop()}`;

          if (
            !acceptTypes.some(
              (type) =>
                type === fileType ||
                type === fileExtension ||
                (type.includes("/*") &&
                  fileType.startsWith(type.replace("/*", "/"))),
            )
          ) {
            rejectionMessage = "File type not accepted";
            propsRef.current.onFileReject?.(file, rejectionMessage);
            rejected = true;
            invalid = true;
          }
        }

        if (maxSize && file.size > maxSize) {
          rejectionMessage = "File too large";
          propsRef.current.onFileReject?.(file, rejectionMessage);
          rejected = true;
          invalid = true;
        }

        if (!rejected) {
          acceptedFiles.push(file);
        } else {
          rejectedFiles.push({ file, message: rejectionMessage });
        }
      }

      if (invalid) {
        store.set("invalid", invalid);
        invalidTimeout.start(2000, () => {
          store.set("invalid", false);
        });
      }

      if (acceptedFiles.length > 0) {
        store.commitFiles([...store.state.files.keys(), ...acceptedFiles]);

        if (propsRef.current.onAccept) {
          propsRef.current.onAccept(acceptedFiles);
        }

        for (const file of acceptedFiles) {
          propsRef.current.onFileAccept?.(file);
        }

        if (propsRef.current.onUpload) {
          requestAnimationFrame(() => {
            void onFilesUpload(acceptedFiles);
          });
        }
      }
    },
    [
      store,
      propsRef,
      invalidTimeout,
      onFilesUpload,
      maxFiles,
      acceptTypes,
      maxSize,
      disabled,
    ],
  );

  const syncInputFiles = React.useCallback(() => {
    if (inputRef.current) {
      setInputFiles(inputRef.current, [...store.state.files.keys()]);
    }
  }, [store]);

  useIsoLayoutEffect(() => {
    syncInputFiles();
    return store.subscribe(syncInputFiles);
  }, [store, syncInputFiles]);

  React.useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;

    // The browser empties the input after the reset event.
    function onFormReset() {
      resetTimeout.start(0, syncInputFiles);
    }

    form.addEventListener("reset", onFormReset);
    return () => form.removeEventListener("reset", onFormReset);
  }, [resetTimeout, syncInputFiles]);

  const onInputChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      onFilesChange(Array.from(event.target.files ?? []));
      syncInputFiles();
    },
    [onFilesChange, syncInputFiles],
  );

  const contextValue = React.useMemo<FileUploadContextValue>(
    () => ({
      dropzoneId,
      inputId,
      listId,
      labelId,
      dir,
      disabled,
      inputRef,
      urlCache,
    }),
    [dropzoneId, inputId, listId, labelId, dir, disabled, urlCache],
  );

  const hasAriaLabel = Boolean(ariaLabel?.trim());

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        dir,
        className: cn("cn-file-upload", className),
        children: (
          <>
            {children}
            <input
              type="file"
              id={inputId}
              aria-label={hasAriaLabel ? ariaLabel : undefined}
              aria-labelledby={hasAriaLabel ? undefined : labelId}
              aria-describedby={dropzoneId}
              ref={inputRef}
              tabIndex={-1}
              accept={accept}
              name={name}
              className="cn-file-upload-2"
              disabled={disabled}
              multiple={multiple}
              required={required}
              onChange={onInputChange}
            />
            {!hasAriaLabel && (
              <div id={labelId} className="cn-file-upload-3">
                {label ?? "File upload"}
              </div>
            )}
          </>
        ),
      },
      props,
    ),
    render,
    state: {
      slot: "file-upload",
      disabled: disabled,
    },
  });

  return (
    <StoreContext.Provider value={store}>
      <FileUploadContext.Provider value={contextValue}>
        {element}
      </FileUploadContext.Provider>
    </StoreContext.Provider>
  );
}

function setInputFiles(input: HTMLInputElement, files: File[]) {
  if (
    files.length === input.files?.length &&
    files.every((file, index) => file === input.files?.[index])
  ) {
    return;
  }

  // jsdom has no DataTransfer.
  if (typeof DataTransfer === "undefined") {
    input.value = "";
    return;
  }

  const dataTransfer = new DataTransfer();
  for (const file of files) {
    dataTransfer.items.add(file);
  }

  input.files = dataTransfer.files;
}

interface FileUploadDropzoneProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {}

function FileUploadDropzone({
  render,
  className,
  onClick: onClickProp,
  onDragOver: onDragOverProp,
  onDragEnter: onDragEnterProp,
  onDragLeave: onDragLeaveProp,
  onDrop: onDropProp,
  onPaste: onPasteProp,
  onKeyDown: onKeyDownProp,
  ...props
}: FileUploadDropzoneProps) {
  const context = useFileUploadContext(DROPZONE_NAME);
  const store = useStoreContext(DROPZONE_NAME);
  const dragOver = useStore(store, selectors.dragOver);
  const invalid = useStore(store, selectors.invalid);

  const propsRef = useValueAsRef({
    onClick: onClickProp,
    onDragOver: onDragOverProp,
    onDragEnter: onDragEnterProp,
    onDragLeave: onDragLeaveProp,
    onDrop: onDropProp,
    onPaste: onPasteProp,
    onKeyDown: onKeyDownProp,
  });

  const onClick = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      propsRef.current.onClick?.(event);

      if (event.defaultPrevented) return;

      const target = event.target;

      const isFromTrigger =
        target instanceof Element &&
        target.closest('[data-slot="file-upload-trigger"]');

      if (!isFromTrigger) {
        context.inputRef.current?.click();
      }
    },
    [context.inputRef, propsRef],
  );

  const onDragOver = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      propsRef.current.onDragOver?.(event);

      if (event.defaultPrevented) return;

      event.preventDefault();
      store.set("dragOver", true);
    },
    [store, propsRef],
  );

  const onDragEnter = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      propsRef.current.onDragEnter?.(event);

      if (event.defaultPrevented) return;

      event.preventDefault();
      store.set("dragOver", true);
    },
    [store, propsRef],
  );

  const onDragLeave = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      propsRef.current.onDragLeave?.(event);

      if (event.defaultPrevented) return;

      const relatedTarget = event.relatedTarget;
      if (
        relatedTarget instanceof Element &&
        contains(event.currentTarget, relatedTarget)
      ) {
        return;
      }

      event.preventDefault();
      store.set("dragOver", false);
    },
    [store, propsRef],
  );

  const onDrop = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      propsRef.current.onDrop?.(event);

      if (event.defaultPrevented) return;

      event.preventDefault();
      store.set("dragOver", false);

      const files = Array.from(event.dataTransfer.files);
      const inputElement = context.inputRef.current;
      if (!inputElement) return;

      setInputFiles(inputElement, files);
      inputElement.dispatchEvent(new Event("change", { bubbles: true }));
    },
    [store, context.inputRef, propsRef],
  );

  const onPaste = React.useCallback(
    (event: React.ClipboardEvent<HTMLDivElement>) => {
      propsRef.current.onPaste?.(event);

      if (event.defaultPrevented) return;

      event.preventDefault();
      store.set("dragOver", false);

      const items = event.clipboardData?.items;
      if (!items) return;

      const files: File[] = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item?.kind === "file") {
          const file = item.getAsFile();
          if (file) {
            files.push(file);
          }
        }
      }

      if (files.length === 0) return;

      const inputElement = context.inputRef.current;
      if (!inputElement) return;

      setInputFiles(inputElement, files);
      inputElement.dispatchEvent(new Event("change", { bubbles: true }));
    },
    [store, context.inputRef, propsRef],
  );

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      propsRef.current.onKeyDown?.(event);

      if (
        !event.defaultPrevented &&
        (event.key === "Enter" || event.key === " ")
      ) {
        event.preventDefault();
        context.inputRef.current?.click();
      }
    },
    [context.inputRef, propsRef],
  );

  return useRender({
    defaultTagName: "div",
    props: {
      role: "region",
      id: context.dropzoneId,
      "aria-controls": `${context.inputId} ${context.listId}`,
      "aria-disabled": context.disabled,
      "aria-invalid": invalid,
      dir: context.dir,
      tabIndex: context.disabled ? undefined : 0,
      className: cn("cn-file-upload-dropzone", className),
      onClick,
      onDragEnter,
      onDragLeave,
      onDragOver,
      onDrop,
      onKeyDown,
      onPaste,
      ...props,
    },
    render,
    state: {
      slot: "file-upload-dropzone",
      disabled: context.disabled,
      dragging: dragOver,
      invalid: invalid,
    },
  });
}

interface FileUploadTriggerProps
  extends React.ComponentProps<"button">, useRender.ComponentProps<"button"> {}

function FileUploadTrigger({
  render,
  onClick: onClickProp,
  ...props
}: FileUploadTriggerProps) {
  const context = useFileUploadContext(TRIGGER_NAME);

  const propsRef = useValueAsRef({
    onClick: onClickProp,
  });

  const onClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      propsRef.current.onClick?.(event);

      if (event.defaultPrevented) return;

      context.inputRef.current?.click();
    },
    [context.inputRef, propsRef],
  );

  return useRender({
    defaultTagName: "button",
    props: {
      type: "button",
      "aria-controls": context.inputId,
      disabled: context.disabled,
      onClick,
      ...props,
    },
    render,
    state: {
      slot: "file-upload-trigger",
      disabled: context.disabled,
    },
  });
}

interface FileUploadListProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {
  orientation?: "horizontal" | "vertical";
  forceMount?: boolean;
}

function FileUploadList({
  className,
  orientation = "vertical",
  render,
  forceMount,
  ...props
}: FileUploadListProps) {
  const context = useFileUploadContext(LIST_NAME);
  const store = useStoreContext(LIST_NAME);
  const fileCount = useStore(store, selectors.fileCount);
  const shouldRender = forceMount || fileCount > 0;

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        role: "list",
        id: context.listId,
        "aria-orientation": orientation,
        dir: context.dir,
        className: cn(
          "cn-file-upload-list",
          orientation === "horizontal" && "flex-row overflow-x-auto p-1.5",
          className,
        ),
      },
      props,
    ),
    render,
    state: {
      slot: "file-upload-list",
      orientation,
      state: shouldRender ? "active" : "inactive",
    },
  });

  if (!shouldRender) return null;

  return element;
}

interface FileUploadItemContextValue {
  id: string;
  fileState: FileState | undefined;
  nameId: string;
  sizeId: string;
  statusId: string;
  messageId: string;
}

const FileUploadItemContext =
  React.createContext<FileUploadItemContextValue | null>(null);

function useFileUploadItemContext(consumerName: string) {
  const context = React.useContext(FileUploadItemContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ITEM_NAME}\``);
  }
  return context;
}

interface FileUploadItemProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {
  value: File;
}

function FileUploadItem({
  value,
  render,
  className,
  children,
  ...props
}: FileUploadItemProps) {
  const id = React.useId();
  const statusId = `${id}-status`;
  const nameId = `${id}-name`;
  const sizeId = `${id}-size`;
  const messageId = `${id}-message`;

  const context = useFileUploadContext(ITEM_NAME);
  const store = useStoreContext(ITEM_NAME);
  const fileState = useStore(store, selectors.fileState, value);
  const fileCount = useStore(store, selectors.fileCount);
  const fileIndex = useStore(store, selectors.fileIndex, value);

  const itemContext = React.useMemo(
    () => ({
      id,
      fileState,
      nameId,
      sizeId,
      statusId,
      messageId,
    }),
    [id, fileState, statusId, nameId, sizeId, messageId],
  );

  const statusText = fileState?.error
    ? `Error: ${fileState.error}`
    : fileState?.status === "uploading"
      ? `Uploading: ${fileState.progress}% complete`
      : fileState?.status === "success"
        ? "Upload complete"
        : "Ready to upload";

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        role: "listitem",
        id,
        "aria-setsize": fileCount,
        "aria-posinset": fileIndex,
        "aria-describedby": `${nameId} ${sizeId} ${statusId} ${
          fileState?.error ? messageId : ""
        }`,
        "aria-labelledby": nameId,
        dir: context.dir,
        className: cn("cn-file-upload-item", className),
        children: (
          <>
            {children}
            <span id={statusId} className="cn-file-upload-item-2">
              {statusText}
            </span>
          </>
        ),
      },
      props,
    ),
    render,
    state: {
      slot: "file-upload-item",
    },
  });

  if (!fileState) return null;

  return (
    <FileUploadItemContext.Provider value={itemContext}>
      {element}
    </FileUploadItemContext.Provider>
  );
}

interface FileUploadItemPreviewProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {
  previewRender?: (
    file: File,
    fallback: () => React.ReactNode,
  ) => React.ReactNode;
}

function FileUploadItemPreview({
  previewRender,
  render,
  children,
  className,
  ...props
}: FileUploadItemPreviewProps) {
  const itemContext = useFileUploadItemContext(ITEM_PREVIEW_NAME);
  const context = useFileUploadContext(ITEM_PREVIEW_NAME);

  const getDefaultRender = React.useCallback(
    (file: File) => {
      if (itemContext.fileState?.file.type.startsWith("image/")) {
        let url = context.urlCache.get(file);
        if (!url) {
          url = URL.createObjectURL(file);
          context.urlCache.set(file, url);
        }

        return (
          <img
            src={url}
            alt={file.name}
            className="cn-file-upload-item-preview"
          />
        );
      }

      return getFileIcon(file);
    },
    [itemContext.fileState?.file.type, context.urlCache],
  );

  const onPreviewRender = React.useCallback(
    (file: File) => {
      if (previewRender) {
        return previewRender(file, () => getDefaultRender(file));
      }

      return getDefaultRender(file);
    },
    [previewRender, getDefaultRender],
  );

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        "aria-labelledby": itemContext.nameId,
        className: cn("cn-file-upload-item-preview-2", className),
        children: itemContext.fileState ? (
          <>
            {onPreviewRender(itemContext.fileState.file)}
            {children}
          </>
        ) : null,
      },
      props,
    ),
    render,
    state: {
      slot: "file-upload-preview",
    },
  });

  if (!itemContext.fileState) return null;

  return element;
}

interface FileUploadItemMetadataProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {
  size?: "default" | "sm";
}

function FileUploadItemMetadata({
  render,
  size = "default",
  children,
  className,
  ...props
}: FileUploadItemMetadataProps) {
  const context = useFileUploadContext(ITEM_METADATA_NAME);
  const itemContext = useFileUploadItemContext(ITEM_METADATA_NAME);

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        dir: context.dir,
        className: cn("cn-file-upload-item-metadata", className),
        children: children ?? (
          <>
            <span
              id={itemContext.nameId}
              className={cn(
                "cn-file-upload-item-metadata-2",
                size === "sm" && "text-[13px] leading-snug font-normal",
              )}
            >
              {itemContext.fileState?.file.name}
            </span>
            <span
              id={itemContext.sizeId}
              className={cn(
                "cn-file-upload-item-metadata-3",
                size === "sm" && "text-[11px] leading-snug",
              )}
            >
              {itemContext.fileState
                ? formatBytes(itemContext.fileState.file.size)
                : ""}
            </span>
            {itemContext.fileState?.error && (
              <span
                id={itemContext.messageId}
                className="cn-file-upload-item-metadata-4"
              >
                {itemContext.fileState.error}
              </span>
            )}
          </>
        ),
      },
      props,
    ),
    render,
    state: {
      slot: "file-upload-metadata",
    },
  });

  if (!itemContext.fileState) return null;

  return element;
}
interface FileUploadItemProgressProps
  extends React.ComponentProps<"div">, useRender.ComponentProps<"div"> {
  variant?: "linear" | "circular" | "fill";
  size?: number;
  forceMount?: boolean;
}

function FileUploadItemProgress({
  variant = "linear",
  size = 40,
  render,
  forceMount,
  className,
  ...props
}: FileUploadItemProgressProps) {
  const itemContext = useFileUploadItemContext(ITEM_PROGRESS_NAME);

  const shouldRender =
    forceMount ||
    (itemContext.fileState?.progress !== 100 &&
      itemContext.fileState?.progress !== undefined);

  let elementProps: React.ComponentProps<"div"> & {
    children?: React.ReactNode;
  };

  if (variant === "circular") {
    const circumference = 2 * Math.PI * ((size - 4) / 2);
    const strokeDashoffset = itemContext.fileState
      ? circumference - (itemContext.fileState.progress / 100) * circumference
      : circumference;

    elementProps = {
      role: "progressbar",
      "aria-valuemin": 0,
      "aria-valuemax": 100,
      "aria-valuenow": itemContext.fileState?.progress ?? 0,
      "aria-valuetext": `${itemContext.fileState?.progress ?? 0}%`,
      "aria-labelledby": itemContext.nameId,
      className: cn("cn-file-upload-item-progress", className),
      children: (
        <svg
          className="cn-file-upload-item-progress-2"
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          fill="none"
          stroke="currentColor"
        >
          <circle
            className="cn-file-upload-item-progress-3"
            strokeWidth="2"
            cx={size / 2}
            cy={size / 2}
            r={(size - 4) / 2}
          />
          <circle
            className="cn-file-upload-item-progress-4"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            cx={size / 2}
            cy={size / 2}
            r={(size - 4) / 2}
          />
        </svg>
      ),
    };
  } else if (variant === "fill") {
    const progressPercentage = itemContext.fileState?.progress ?? 0;
    const topInset = 100 - progressPercentage;

    elementProps = {
      role: "progressbar",
      "aria-valuemin": 0,
      "aria-valuemax": 100,
      "aria-valuenow": progressPercentage,
      "aria-valuetext": `${progressPercentage}%`,
      "aria-labelledby": itemContext.nameId,
      className: cn("cn-file-upload-item-progress-5", className),
      style: {
        clipPath: `inset(${topInset}% 0% 0% 0%)`,
      },
    };
  } else {
    elementProps = {
      role: "progressbar",
      "aria-valuemin": 0,
      "aria-valuemax": 100,
      "aria-valuenow": itemContext.fileState?.progress ?? 0,
      "aria-valuetext": `${itemContext.fileState?.progress ?? 0}%`,
      "aria-labelledby": itemContext.nameId,
      className: cn("cn-file-upload-item-progress-6", className),
      children: (
        <div
          className="cn-file-upload-item-progress-7"
          style={{
            transform: `translateX(-${100 - (itemContext.fileState?.progress ?? 0)}%)`,
          }}
        />
      ),
    };
  }

  const element = useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(elementProps, props),
    render,
    state: {
      slot: "file-upload-progress",
      variant,
    },
  });

  if (!itemContext.fileState || !shouldRender) return null;

  return element;
}

interface FileUploadItemDeleteProps
  extends React.ComponentProps<"button">, useRender.ComponentProps<"button"> {}

function FileUploadItemDelete({
  render,
  onClick: onClickProp,
  ...props
}: FileUploadItemDeleteProps) {
  const store = useStoreContext(ITEM_DELETE_NAME);
  const itemContext = useFileUploadItemContext(ITEM_DELETE_NAME);

  const onClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      onClickProp?.(event);

      if (!itemContext.fileState || event.defaultPrevented) return;

      const removedFile = itemContext.fileState.file;
      store.commitFiles(
        [...store.state.files.keys()].filter((file) => file !== removedFile),
      );
    },
    [store, itemContext.fileState, onClickProp],
  );

  const element = useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        type: "button",
        "aria-controls": itemContext.id,
        "aria-describedby": itemContext.nameId,
        onClick,
      },
      props,
    ),
    render,
    state: {
      slot: "file-upload-item-delete",
    },
  });

  if (!itemContext.fileState) return null;

  return element;
}

interface FileUploadClearProps
  extends React.ComponentProps<"button">, useRender.ComponentProps<"button"> {
  forceMount?: boolean;
}

function FileUploadClear({
  render,
  forceMount,
  disabled,
  onClick: onClickProp,
  ...props
}: FileUploadClearProps) {
  const context = useFileUploadContext(CLEAR_NAME);
  const store = useStoreContext(CLEAR_NAME);
  const fileCount = useStore(store, selectors.fileCount);

  const isDisabled = disabled || context.disabled;

  const onClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      onClickProp?.(event);

      if (event.defaultPrevented) return;

      store.commitFiles([]);
      store.set("invalid", false);
    },
    [store, onClickProp],
  );

  const shouldRender = forceMount || fileCount > 0;

  const element = useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        type: "button",
        "aria-controls": context.listId,
        disabled: isDisabled,
        onClick,
      },
      props,
    ),
    render,
    state: {
      slot: "file-upload-clear",
      disabled: isDisabled,
    },
  });

  if (!shouldRender) return null;

  return element;
}

export {
  FileUpload,
  FileUploadClear,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemDelete,
  FileUploadItemMetadata,
  FileUploadItemPreview,
  FileUploadItemProgress,
  FileUploadList,
  type FileUploadProps,
  FileUploadTrigger,
  useFileUpload,
};
