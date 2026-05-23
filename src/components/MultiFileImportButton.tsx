import { useRef } from "react";
import { extractCoreCookieOrOriginal } from "@/lib/cookie-extractor";

interface MultiFileImportButtonProps {
  onFilesLoaded: (items: { content: string; fileName: string }[]) => void;
  disabled?: boolean;
}

export default function MultiFileImportButton({
  onFilesLoaded,
  disabled,
}: MultiFileImportButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClick = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const readers: Promise<{ content: string; fileName: string }>[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.name.endsWith(".txt") && !file.name.endsWith(".json")) {
        continue;
      }

      const readerPromise = new Promise<{ content: string; fileName: string }>(
        (resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            const rawContent = reader.result as string;
            resolve({
              content: extractCoreCookieOrOriginal(rawContent),
              fileName: file.name,
            });
          };
          reader.readAsText(file);
        }
      );

      readers.push(readerPromise);
    }

    Promise.all(readers)
      .then((items) => {
        items.sort((a, b) => a.fileName.localeCompare(b.fileName));
        onFilesLoaded(items);
      })
      .catch((err) => {
        console.error("读取文件失败:", err);
      });

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".txt,.json"
        multiple
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        className="relative group px-3 py-1.5 font-pixel text-[10px] uppercase tracking-wider text-mc-gold bg-mc-stone-dark/60 border-2 border-b-[3px] border-r-[3px] border-mc-gold/40 border-b-mc-gold-dark/50 border-r-mc-gold-dark/50 transition-all duration-150 hover:bg-mc-stone-dark hover:border-mc-gold/60 hover:border-b-mc-gold-dark/70 hover:border-r-mc-gold-dark/70 active:border-b-2 active:border-r-2 active:mt-[1px] active:ml-[1px] disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-mc-stone-dark/60 disabled:hover:border-mc-gold/40 disabled:active:mt-0 disabled:active:ml-0 disabled:active:border-b-[3px] disabled:active:border-r-[3px]"
      >
        <span className="flex items-center gap-1.5">
          <svg
            viewBox="0 0 16 16"
            className="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M8 2v8M5 7l3 3 3-3" />
            <path d="M3 11v2a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-2" />
          </svg>
          <span>导入文件</span>
        </span>
      </button>
    </>
  );
}