import type { Meta, StoryObj } from "@storybook/react-vite";
import type { FlexMessage } from "../types";
import { FlexCampaignEditor } from "../wysiwyg/editor/FlexCampaignEditor";
import MenuJson from "./templates/Menu.json";
import ReceiptJson from "./templates/Receipt.json";

/**
 * 複数 Flex Message を同時作成・配信するキャンペーンエディタ。
 *
 * - メッセージリストで 追加/削除/並替/複製/選択
 * - 選択した 1 件を WYSIWYG で編集（altText も編集可）
 * - プレビュータブで全メッセージをトーク画面に連結表示
 * - 配信は children のボタンから（messages 配列をそのまま渡す）
 */

const initial: FlexMessage[] = [
	{
		type: "flex",
		altText: "お支払いありがとうございました",
		contents: ReceiptJson as FlexMessage["contents"],
	},
	{
		type: "flex",
		altText: "今週のおすすめメニュー",
		contents: MenuJson as FlexMessage["contents"],
	},
];

const meta: Meta<typeof FlexCampaignEditor> = {
	title: "WysiwygEditor/キャンペーン エディタ（複数メッセージ）",
	component: FlexCampaignEditor,
	parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<typeof FlexCampaignEditor>;

export const Default: Story = {
	render: () => <FlexCampaignEditor value={initial} />,
};
