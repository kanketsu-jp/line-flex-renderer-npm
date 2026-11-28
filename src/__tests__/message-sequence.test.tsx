import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MessageSequencePreview } from "../components/MessageSequencePreview";
import type { FlexMessage } from "../types";
import { FlexCampaignEditor } from "../wysiwyg/editor/FlexCampaignEditor";

type TestGlobals = {
	__roInstances: unknown[];
	__containerWidth: number;
};
const g = () => globalThis as unknown as TestGlobals;

const two = (): FlexMessage[] => [
	{
		type: "flex",
		altText: "1つ目",
		contents: {
			type: "bubble",
			body: {
				type: "box",
				layout: "vertical",
				contents: [{ type: "text", text: "1つ目" }],
			},
		},
	},
	{
		type: "flex",
		altText: "2つ目",
		contents: {
			type: "bubble",
			body: {
				type: "box",
				layout: "vertical",
				contents: [{ type: "text", text: "2つ目" }],
			},
		},
	},
];

beforeEach(() => {
	g().__roInstances = [];
	g().__containerWidth = 1200;
});

describe("MessageSequencePreview", () => {
	it("複数メッセージのバブルがトーク内に連結表示される", () => {
		render(<MessageSequencePreview messages={two()} />);
		const frame = document.querySelector("div");
		expect(frame).not.toBeNull();
		// 各メッセージのバブル（box-shadow を持つ白い吹き出し）が 2 件
		const bubbles = [...document.querySelectorAll("div")].filter(
			(d) =>
				(d as HTMLElement).style.boxShadow &&
				d.style.backgroundColor === "rgb(255, 255, 255)",
		);
		expect(bubbles.length).toBeGreaterThanOrEqual(2);
	});

	it("空配列なら「メッセージなし」を表示", () => {
		render(<MessageSequencePreview messages={[]} />);
		expect(screen.getByText("メッセージなし")).toBeTruthy();
	});

	it("showAltText で代替テキストを表示", () => {
		render(<MessageSequencePreview messages={two()} showAltText />);
		expect(screen.getAllByText(/alt: /).length).toBe(2);
	});
});

describe("FlexCampaignEditor", () => {
	it("初期 1 件。追加すると 2 件になり onChange が呼ばれる", async () => {
		const onChange = vi.fn();
		render(<FlexCampaignEditor onChange={onChange} />);
		expect(screen.getByText("1 / 5 メッセージ")).toBeTruthy();
		fireEvent.click(screen.getByRole("button", { name: "メッセージを追加" }));
		await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
		expect(screen.getByText("2 / 5 メッセージ")).toBeTruthy();
		expect((onChange.mock.calls[0][0] as FlexMessage[]).length).toBe(2);
	});

	it("削除で 1 件に戻る。1 件以下では削除できない", async () => {
		const onChange = vi.fn();
		render(<FlexCampaignEditor value={two()} onChange={onChange} />);
		const del = screen.getAllByRole("button", { name: "削除" })[1];
		fireEvent.click(del);
		await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
		expect((onChange.mock.calls[0][0] as FlexMessage[]).length).toBe(1);
		// 1 件のとき削除は disabled
		expect(screen.getByRole("button", { name: "削除" })).toBeDisabled();
	});

	it("並べ替え（下へ）で順序が入れ替わり選択も追従", async () => {
		const onChange = vi.fn();
		render(<FlexCampaignEditor value={two()} onChange={onChange} />);
		fireEvent.click(screen.getAllByRole("button", { name: "下へ移動" })[0]);
		await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
		const next = onChange.mock.calls[0][0] as FlexMessage[];
		expect(next[0].altText).toBe("2つ目");
	});

	it("メッセージ選択を切り替えるとaltText入力が変わる", () => {
		render(<FlexCampaignEditor value={two()} />);
		const input = screen.getByLabelText("代替テキスト") as HTMLInputElement;
		expect(input.value).toBe("1つ目");
		fireEvent.click(screen.getByRole("button", { name: "#2" }));
		expect(input.value).toBe("2つ目");
	});

	it("部品編集が選択中メッセージに反映される（onChange で contents 更新）", async () => {
		const onChange = vi.fn();
		render(<FlexCampaignEditor value={two()} onChange={onChange} />);
		// 1つ目のメッセージの body に部品を足す（Divider の＋）
		const plus = screen.getAllByRole("button", { name: "ここに部品を追加" })[0];
		fireEvent.click(plus);
		fireEvent.click(await screen.findByRole("button", { name: /テキスト/ }));
		await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
		const next = onChange.mock.calls[0][0] as FlexMessage[];
		expect(next[0].contents.body?.contents?.length).toBe(2);
		// 2つ目は無傷
		expect(next[1].contents.body?.contents?.length).toBe(1);
	});

	it("プレビュータブで全メッセージが連結表示される", async () => {
		render(<FlexCampaignEditor value={two()} />);
		fireEvent.click(screen.getByRole("button", { name: "プレビュー" }));
		await waitFor(() =>
			expect(screen.getByText("1つ目", { selector: "p" })).toBeTruthy(),
		);
		expect(screen.getByText("2つ目", { selector: "p" })).toBeTruthy();
	});
});
