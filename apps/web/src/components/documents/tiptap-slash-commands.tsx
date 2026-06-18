"use client";
import { useState, useEffect, useCallback, useRef, forwardRef, useImperativeHandle, } from "react";
import { Extension, ReactRenderer } from "@tiptap/react";
import Suggestion from "@tiptap/suggestion";
import type { SuggestionOptions, SuggestionProps } from "@tiptap/suggestion";
import { Heading1, Heading2, Heading3, List, ListOrdered, Quote, Code, Minus, Table, type LucideIcon, } from "lucide-react";
import { cn } from "@/lib/utils";
interface SlashCommandItem {
    title: string;
    description: string;
    icon: LucideIcon;
    command: (props: {
        editor: any;
        range: any;
    }) => void;
}
const slashCommandItems: SlashCommandItem[] = [
    {
        title: "Titulo 1",
        description: "Titulo grande",
        icon: Heading1,
        command: ({ editor, range }) => {
            editor.chain().focus().deleteRange(range).setHeading({ level: 1 }).run();
        },
    },
    {
        title: "Titulo 2",
        description: "Titulo medio",
        icon: Heading2,
        command: ({ editor, range }) => {
            editor.chain().focus().deleteRange(range).setHeading({ level: 2 }).run();
        },
    },
    {
        title: "Titulo 3",
        description: "Titulo pequeno",
        icon: Heading3,
        command: ({ editor, range }) => {
            editor.chain().focus().deleteRange(range).setHeading({ level: 3 }).run();
        },
    },
    {
        title: "Lista",
        description: "Lista com marcadores",
        icon: List,
        command: ({ editor, range }) => {
            editor.chain().focus().deleteRange(range).toggleBulletList().run();
        },
    },
    {
        title: "Lista numerada",
        description: "Lista com numeros",
        icon: ListOrdered,
        command: ({ editor, range }) => {
            editor.chain().focus().deleteRange(range).toggleOrderedList().run();
        },
    },
    {
        title: "Citacao",
        description: "Bloco de citacao",
        icon: Quote,
        command: ({ editor, range }) => {
            editor.chain().focus().deleteRange(range).toggleBlockquote().run();
        },
    },
    {
        title: "Codigo",
        description: "Bloco de codigo",
        icon: Code,
        command: ({ editor, range }) => {
            editor.chain().focus().deleteRange(range).toggleCodeBlock().run();
        },
    },
    {
        title: "Divisor",
        description: "Linha divisoria",
        icon: Minus,
        command: ({ editor, range }) => {
            editor.chain().focus().deleteRange(range).setHorizontalRule().run();
        },
    },
    {
        title: "Tabela",
        description: "Tabela 3x3",
        icon: Table,
        command: ({ editor, range }) => {
            editor
                .chain()
                .focus()
                .deleteRange(range)
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run();
        },
    },
];
interface CommandListRef {
    onKeyDown: (props: {
        event: KeyboardEvent;
    }) => boolean;
}
const CommandList = forwardRef<CommandListRef, SuggestionProps<SlashCommandItem>>((props, ref) => {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const containerRef = useRef<HTMLDivElement>(null);
    const items = props.items;
    useEffect(() => {
        setSelectedIndex(0);
    }, [items]);
    useEffect(() => {
        const container = containerRef.current;
        if (!container)
            return;
        const selected = container.children[selectedIndex] as HTMLElement | undefined;
        if (selected) {
            selected.scrollIntoView({ block: "nearest" });
        }
    }, [selectedIndex]);
    const selectItem = useCallback((index: number) => {
        const item = items[index];
        if (item) {
            props.command(item);
        }
    }, [items, props]);
    useImperativeHandle(ref, () => ({
        onKeyDown: ({ event }: {
            event: KeyboardEvent;
        }) => {
            if (event.key === "ArrowUp") {
                setSelectedIndex((prev) => (prev + items.length - 1) % items.length);
                return true;
            }
            if (event.key === "ArrowDown") {
                setSelectedIndex((prev) => (prev + 1) % items.length);
                return true;
            }
            if (event.key === "Enter") {
                selectItem(selectedIndex);
                return true;
            }
            return false;
        },
    }));
    if (items.length === 0)
        return null;
    return (<div ref={containerRef} className="z-50 max-h-[280px] w-56 overflow-y-auto rounded-lg border bg-popover p-1 shadow-lg">
        {items.map((item, index) => {
            const Icon = item.icon;
            return (<button key={item.title} type="button" onClick={() => selectItem(index)} className={cn("flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors", index === selectedIndex
                    ? "bg-accent text-accent-foreground"
                    : "text-foreground hover:bg-accent/50")}>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border bg-background">
                <Icon className="h-4 w-4 text-muted-foreground"/>
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium text-[13px] leading-tight">
                  {item.title}
                </p>
                <p className="truncate text-xs text-muted-foreground leading-tight">
                  {item.description}
                </p>
              </div>
            </button>);
        })}
      </div>);
});
CommandList.displayName = "CommandList";
function createSuggestionRenderer() {
    let component: ReactRenderer<CommandListRef> | null = null;
    let popup: HTMLDivElement | null = null;
    return {
        onStart: (props: SuggestionProps<SlashCommandItem>) => {
            component = new ReactRenderer(CommandList, {
                props,
                editor: props.editor,
            });
            popup = document.createElement("div");
            popup.style.position = "absolute";
            popup.style.zIndex = "50";
            document.body.appendChild(popup);
            popup.appendChild(component.element);
            updatePosition(popup, props.clientRect);
        },
        onUpdate: (props: SuggestionProps<SlashCommandItem>) => {
            component?.updateProps(props);
            if (popup)
                updatePosition(popup, props.clientRect);
        },
        onKeyDown: (props: {
            event: KeyboardEvent;
        }) => {
            if (props.event.key === "Escape") {
                cleanup();
                return true;
            }
            return component?.ref?.onKeyDown(props) ?? false;
        },
        onExit: () => {
            cleanup();
        },
    };
    function updatePosition(el: HTMLDivElement, clientRect: (() => DOMRect | null) | null | undefined) {
        if (!clientRect)
            return;
        const rect = clientRect();
        if (!rect)
            return;
        el.style.left = `${rect.left + window.scrollX}px`;
        el.style.top = `${rect.bottom + window.scrollY + 4}px`;
    }
    function cleanup() {
        popup?.remove();
        popup = null;
        component?.destroy();
        component = null;
    }
}
export const SlashCommands = Extension.create({
    name: "slashCommands",
    addOptions() {
        return {
            suggestion: {
                char: "/",
                command: ({ editor, range, props, }: {
                    editor: any;
                    range: any;
                    props: SlashCommandItem;
                }) => {
                    props.command({ editor, range });
                },
                items: ({ query }: {
                    query: string;
                }) => {
                    return slashCommandItems.filter((item) => item.title.toLowerCase().includes(query.toLowerCase()));
                },
                render: createSuggestionRenderer,
            } satisfies Partial<SuggestionOptions<SlashCommandItem>>,
        };
    },
    addProseMirrorPlugins() {
        return [
            Suggestion({
                editor: this.editor,
                ...this.options.suggestion,
            }),
        ];
    },
});
