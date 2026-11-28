import type React from "react";
import type { FlexMessage } from "../types";
import { FlexMessagePreview } from "./FlexMessagePreview";
import { LineChatFrame } from "./LineChatFrame";

export interface MessageSequencePreviewProps {
	/** Messaging API の messages 配列（各要素が type: "flex" のメッセージ） */
	messages: FlexMessage[];
	/** トーク画面のヘッダー名（既定 "トーク"） */
	accountName?: string;
	/** アバター画像 URL（未指定時は緑の BOT アイコン） */
	avatarUrl?: string;
	/** フレーム幅（数値(px)または CSS 文字列。既定 375） */
	width?: number | string;
	/** チャット領域の高さ（既定 480） */
	height?: number;
	/** 各メッセージの altText を確認用に表示するか（既定 false） */
	showAltText?: boolean;
	/** 追加の className */
	className?: string;
	/** 追加の inline style */
	style?: React.CSSProperties;
}

/**
 * 複数の Flex Message を実際の配信時（messages 配列）のように
 * 1 つの LINE トーク画面へ連結してプレビューする。
 *
 * 実 LINE と同様に、連続する同一送信者のバブルは隙間を詰めて縦に並び、
 * 送信時刻は最後の吹き出しにだけ表示する。
 */
export function MessageSequencePreview({
	messages,
	accountName,
	avatarUrl,
	width,
	height = 480,
	showAltText = false,
	className,
	style,
}: MessageSequencePreviewProps) {
	const list = messages.filter((m) => m?.type === "flex");
	const last = list.length - 1;

	return (
		<LineChatFrame
			accountName={accountName}
			avatarUrl={avatarUrl}
			width={typeof width === "number" ? width : undefined}
			height={height}
		>
			<div
				className={className}
				style={{
					display: "flex",
					flexDirection: "column",
					gap: 6,
					...(typeof width === "string" ? { width } : {}),
					...style,
				}}
			>
				{list.map((message, i) => {
					const isLast = i === last;
					return (
						<div
							// biome-ignore lint/suspicious/noArrayIndexKey: messages 配列の並び順が実質キー（altText は重複可）
							key={`${i}-${message.altText}-${(message.contents as { type?: string }).type}`}
							style={{
								position: "relative",
								// 最後の吹き出しにだけ送信時刻を重ねる（実 LINE と同じ）
								paddingBottom: isLast ? 18 : 0,
							}}
						>
							<FlexMessagePreview json={message.contents} />
							{isLast && (
								<span
									style={{
										position: "absolute",
										right: 0,
										bottom: 2,
										fontSize: 10,
										color: "#8a8f95",
										pointerEvents: "none",
									}}
								>
									12:00
								</span>
							)}
							{showAltText && message.altText && (
								<p
									style={{
										margin: "4px 0 0",
										fontSize: 10,
										color: "#8a8f95",
										lineHeight: 1.4,
									}}
									title="配信時の通知などに使われる代替テキスト"
								>
									alt: {message.altText}
								</p>
							)}
						</div>
					);
				})}
				{list.length === 0 && (
					<div
						style={{
							alignSelf: "center",
							backgroundColor: "rgba(0,0,0,0.24)",
							color: "#fff",
							fontSize: 10,
							fontWeight: 600,
							borderRadius: 999,
							padding: "3px 10px",
						}}
					>
						メッセージなし
					</div>
				)}
			</div>
		</LineChatFrame>
	);
}
