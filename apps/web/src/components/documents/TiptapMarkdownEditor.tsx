"use client";
import { useEffect, useRef, useMemo } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import { BubbleMenu, FloatingMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableHeader from "@tiptap/extension-table-header";
import TableCell from "@tiptap/extension-table-cell";
import { Markdown } from "tiptap-markdown";
import { SlashCommands } from "./tiptap-slash-commands";
import { Bold, Italic, Underline as UnderlineIcon, Strikethrough, Code, Highlighter, Plus, } from "lucide-react";
import { cn } from "@/lib/utils";
export function TiptapMarkdownEditor(props: {
    markdown: string;
    revision: number;
    editable?: boolean;
    onMarkdownChange: (markdown: string) => void;
    className?: string;
    compact?: boolean;
}) {
    const { markdown, revision, editable = true, onMarkdownChange, className, compact = false, } = props;
    const suppressOnChangeRef = useRef(false);
    const changeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const markdownRef = useRef(markdown);
    useEffect(() => {
        markdownRef.current = markdown;
    }, [markdown]);
    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                heading: { levels: [1, 2, 3, 4] },
            }),
            Underline,
            Highlight,
            Placeholder.configure({
                placeholder: 'Digite "/" para ver opções de formatação...',
            }),
            Table.configure({
                resizable: false,
            }),
            TableRow,
            TableHeader,
            TableCell,
            Markdown.configure({
                html: false,
                transformPastedText: true,
                transformCopiedText: true,
            }),
            SlashCommands,
        ],
        content: markdown,
        editable,
        onUpdate: ({ editor }) => {
            if (suppressOnChangeRef.current)
                return;
            if (changeTimeoutRef.current)
                clearTimeout(changeTimeoutRef.current);
            changeTimeoutRef.current = setTimeout(() => {
                const md = (editor.storage as Record<string, any>).markdown.getMarkdown();
                onMarkdownChange(md);
            }, 250);
        },
        immediatelyRender: false,
    });
    useEffect(() => {
        if (editor && editor.isEditable !== editable) {
            editor.setEditable(editable);
        }
    }, [editor, editable]);
    useEffect(() => {
        if (!editor)
            return;
        suppressOnChangeRef.current = true;
        editor.commands.setContent(markdownRef.current);
        setTimeout(() => {
            suppressOnChangeRef.current = false;
        }, 0);
    }, [editor, revision]);
    useEffect(() => {
        return () => {
            if (changeTimeoutRef.current)
                clearTimeout(changeTimeoutRef.current);
        };
    }, []);
    const containerClassName = useMemo(() => {
        const classes = ["h-full min-h-0 w-full bg-transparent text-sm"];
        if (compact)
            classes.push("tiptap-compact");
        if (className)
            classes.push(className);
        return classes.filter(Boolean).join(" ");
    }, [className, compact]);
    if (!editor)
        return null;
    return (<div className={containerClassName}>
      {editable && (<>
        <BubbleMenu editor={editor} options={{ placement: "top" }} className="flex items-center gap-0.5 rounded-lg border bg-popover p-1 shadow-md">
          <BubbleButton active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} title="Negrito">
            <Bold className="h-4 w-4"/>
          </BubbleButton>
          <BubbleButton active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} title="Itálico">
            <Italic className="h-4 w-4"/>
          </BubbleButton>
          <BubbleButton active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Sublinhado">
            <UnderlineIcon className="h-4 w-4"/>
          </BubbleButton>
          <BubbleButton active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()} title="Tachado">
            <Strikethrough className="h-4 w-4"/>
          </BubbleButton>
          <BubbleButton active={editor.isActive("code")} onClick={() => editor.chain().focus().toggleCode().run()} title="Código">
            <Code className="h-4 w-4"/>
          </BubbleButton>
          <BubbleButton active={editor.isActive("highlight")} onClick={() => editor.chain().focus().toggleHighlight().run()} title="Destaque">
            <Highlighter className="h-4 w-4"/>
          </BubbleButton>
        </BubbleMenu>
        <FloatingMenu editor={editor} options={{ placement: "left" }} className="floating-add-button">
          <button type="button" title="Adicionar bloco" onClick={() => {
                editor.chain().focus().insertContent("/").run();
            }} className="flex h-6 w-6 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-foreground">
            <Plus className="h-3.5 w-3.5"/>
          </button>
        </FloatingMenu>
        </>)}
      <EditorContent editor={editor} className="h-full min-h-0"/>
    </div>);
}
function BubbleButton(props: {
    active: boolean;
    onClick: () => void;
    title: string;
    children: React.ReactNode;
}) {
    return (<button type="button" onClick={props.onClick} title={props.title} className={cn("rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground", props.active && "bg-accent text-foreground")}>
      {props.children}
    </button>);
}
