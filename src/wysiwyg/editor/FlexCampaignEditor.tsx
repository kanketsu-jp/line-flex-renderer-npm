import { ArrowDown, ArrowUp, Copy, Eye, Plus, Trash2 } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { MessageSequencePreview } from "../../components/MessageSequencePreview";
import type { FlexBubble, FlexMessage } from "../../types";
import { useContainerLayout } from "../layout/MobileShared";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { cn } from "../ui/utils";
import { FlexWysiwygEditor } from "./FlexWysiwygEditor";

/**
 * FlexCampaignEditor — 複数の Flex Message を同時に作成し、
 * 実際の配信（messages 配列）と同じ形で出力するエディタ。
 *
 * - メッセージリスト: 追加 / 削除 / 並べ替え / 複製 / 選択（altText 編集つき）
 * - 編集: 選択した 1 件を FlexWysiwygEditor で編集
 * - プレビュー: 全メッセージを 1 つのトーク画面に連結表示
 * - Messaging API の上限は 5 件（超過は警告のみで入力可）
 * - ナビ（配信/保存など）は children で呼び出し側が自由に配置
 */

const MAX_MESSAGES = 5;

function emptyMessage(index: number): FlexMessage {
	return {
		type: "flex",
		altText: `メッセージ ${index + 1}`,
		contents: {
			type: "bubble",
			body: { type: "box", layout: "vertical", spacing: "md", contents: [] },
		},
	};
}

export interface FlexCampaignEditorProps {
	/** 初期メッセージ一覧（未指定なら空 1 件で開始） */
	value?: FlexMessage[];
	/** メッセージ一覧の変更を通知（配信時はこの配列を messages へ渡す） */
	onChange?: (messages: FlexMessage[]) => void;
	/** 差し込み保護 URI（各メッセージの編集に適用） */
	lockedUris?: string[];
	/** ホスト側画像アップローダ */
	onImageUpload?: (file: File) => Promise<string>;
	/** 下部ナビ領域（配信ボタンなど、呼び出し側が配置） */
	children?: React.ReactNode;
	className?: string;
	style?: React.CSSProperties;
}

export function FlexCampaignEditor({
	value,
	onChange,
	lockedUris,
	onImageUpload,
	children,
	className,
	style,
}: FlexCampaignEditorProps) {
	const initial = value ?? [emptyMessage(0)];
	const [messages, setMessages] = useState<FlexMessage[]>(initial);
	const [selected, setSelected] = useState(0);
	const [tab, setTab] = useState<"edit" | "preview">("edit");
	const { narrow } = useContainerLayout();

	const emit = (next: FlexMessage[]) => {
		setMessages(next);
		onChange?.(next);
	};

	const current = messages[selected];
	const currentBubble = (current?.contents ??
		emptyMessage(selected).contents) as FlexBubble;

	const patchMessage = (index: number, patch: Partial<FlexMessage>) => {
		emit(messages.map((m, i) => (i === index ? { ...m, ...patch } : m)));
	};

	const addMessage = () => {
		if (messages.length >= MAX_MESSAGES) return;
		emit([...messages, emptyMessage(messages.length)]);
		setSelected(messages.length);
	};

	const removeMessage = (index: number) => {
		if (messages.length <= 1) return;
		const next = messages.filter((_, i) => i !== index);
		emit(next);
		setSelected(Math.min(selected, next.length - 1));
	};

	const moveMessage = (index: number, delta: number) => {
		const target = index + delta;
		if (target < 0 || target >= messages.length) return;
		const next = [...messages];
		const [item] = next.splice(index, 1);
		next.splice(target, 0, item);
		emit(next);
		setSelected(target);
	};

	const duplicateMessage = (index: number) => {
		if (messages.length >= MAX_MESSAGES) return;
		const next = [...messages];
		next.splice(index + 1, 0, structuredClone(messages[index]));
		emit(next);
		setSelected(index + 1);
	};

	const overLimit = messages.length > MAX_MESSAGES;

	return (
		<div
			className={cn("flex h-full min-h-0 flex-col bg-[#EEF1F4]", className)}
			style={style}
		>
			{/* ヘッダー: メッセージ一覧 */}
			<header className="shrink-0 border-b bg-background px-3 py-2">
				<div className="flex items-center gap-2">
					<Badge variant="secondary" className="h-6 whitespace-nowrap">
						キャンペーン
					</Badge>
					<span className="text-xs text-muted-foreground">
						{messages.length} / {MAX_MESSAGES} メッセージ
						{overLimit && (
							<span className="ml-1 font-bold text-destructive">
								（配信上限は {MAX_MESSAGES} 件）
							</span>
						)}
					</span>
					<div className="flex-1" />
					{/* 編集 / プレビュー 切替 */}
					<fieldset aria-label="編集とプレビューの切替" className="flex gap-1">
						{(
							[
								["edit", "編集", <Eye key="e" className="size-3.5" />],
								[
									"preview",
									"プレビュー",
									<Copy key="p" className="size-3.5" />,
								],
							] as const
						).map(([key, label, icon]) => (
							<button
								key={key}
								type="button"
								aria-pressed={tab === key}
								onClick={() => setTab(key)}
								className={cn(
									"h-8 rounded-lg border px-3 text-xs font-bold cursor-pointer transition-colors",
									tab === key
										? "border-primary bg-primary/10 text-primary"
										: "border-border bg-background hover:bg-muted",
								)}
							>
								<span className="flex items-center gap-1.5">
									{icon}
									{label}
								</span>
							</button>
						))}
					</fieldset>
				</div>

				{/* メッセージチップス */}
				<fieldset
					className="mt-2 flex flex-wrap gap-1.5"
					aria-label="メッセージ一覧"
				>
					{messages.map((m, i) => (
						<div
							// biome-ignore lint/suspicious/noArrayIndexKey: メッセージの並び順が実質キー
							key={i}
							className={cn(
								"flex h-8 items-center gap-1 rounded-lg border px-1.5",
								i === selected
									? "border-primary bg-primary/10"
									: "border-border bg-background",
							)}
						>
							<button
								type="button"
								onClick={() => setSelected(i)}
								className="h-6 rounded px-1.5 text-xs font-semibold cursor-pointer"
								aria-current={i === selected}
								title={m.altText}
							>
								#{i + 1}
							</button>
							<span className="max-w-32 truncate text-xs text-muted-foreground">
								{m.altText}
							</span>
							<span className="flex items-center gap-0.5">
								<button
									type="button"
									aria-label="上へ移動"
									disabled={i === 0}
									onClick={() => moveMessage(i, -1)}
									className="size-6 rounded cursor-pointer disabled:opacity-30"
								>
									<ArrowUp className="mx-auto size-3" />
								</button>
								<button
									type="button"
									aria-label="下へ移動"
									disabled={i === messages.length - 1}
									onClick={() => moveMessage(i, 1)}
									className="size-6 rounded cursor-pointer disabled:opacity-30"
								>
									<ArrowDown className="mx-auto size-3" />
								</button>
								<button
									type="button"
									aria-label="複製"
									disabled={messages.length >= MAX_MESSAGES}
									onClick={() => duplicateMessage(i)}
									className="size-6 rounded cursor-pointer disabled:opacity-30"
								>
									<Copy className="mx-auto size-3" />
								</button>
								<button
									type="button"
									aria-label="削除"
									disabled={messages.length <= 1}
									onClick={() => removeMessage(i)}
									className="size-6 rounded cursor-pointer disabled:opacity-30"
								>
									<Trash2 className="mx-auto size-3 text-destructive" />
								</button>
							</span>
						</div>
					))}
					<Button
						size="sm"
						variant="outline"
						className="h-8 gap-1 text-xs"
						onClick={addMessage}
						disabled={messages.length >= MAX_MESSAGES}
						aria-label="メッセージを追加"
					>
						<Plus className="size-3.5" />
						追加
					</Button>
				</fieldset>

				{/* 選択中メッセージの altText */}
				{tab === "edit" && current && (
					<label className="mt-2 flex items-center gap-2 text-xs">
						<span className="shrink-0 font-semibold text-muted-foreground">
							代替テキスト（通知に表示）
						</span>
						<input
							type="text"
							value={current.altText}
							onChange={(e) =>
								patchMessage(selected, { altText: e.target.value })
							}
							className="h-8 flex-1 rounded-lg border bg-background px-2"
							aria-label="代替テキスト"
						/>
					</label>
				)}
			</header>

			{/* 本体 */}
			{tab === "edit" ? (
				<div className="flex min-h-0 flex-1 flex-col">
					<FlexWysiwygEditor
						key={selected}
						value={currentBubble}
						lockedUris={lockedUris}
						onImageUpload={onImageUpload}
						onChange={(next) => patchMessage(selected, { contents: next })}
					/>
				</div>
			) : (
				<div className="flex min-h-0 flex-1 justify-center overflow-y-auto p-4">
					<MessageSequencePreview
						messages={messages}
						width={narrow ? "100%" : 360}
					/>
				</div>
			)}

			{/* 呼び出し側ナビ */}
			{children && (
				<footer className="shrink-0 border-t bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] [&>*]:min-h-11">
					{children}
				</footer>
			)}
		</div>
	);
}
