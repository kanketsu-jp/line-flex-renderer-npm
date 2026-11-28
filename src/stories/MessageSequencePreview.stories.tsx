import type { Meta, StoryObj } from "@storybook/react-vite";
import { MessageSequencePreview } from "../components/MessageSequencePreview";
import type { FlexMessage } from "../types";
import HotelJson from "./templates/Hotel.json";
import MenuJson from "./templates/Menu.json";
import ReceiptJson from "./templates/Receipt.json";

const messages: FlexMessage[] = [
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
	{
		type: "flex",
		altText: "セールのお知らせ",
		contents: HotelJson as FlexMessage["contents"],
	},
];

const meta: Meta<typeof MessageSequencePreview> = {
	title: "MessageSequencePreview",
	component: MessageSequencePreview,
	parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<typeof MessageSequencePreview>;

export const Default: Story = {
	args: { messages },
};

export const WithAltText: Story = {
	args: { messages: messages.slice(0, 2), showAltText: true },
};

export const Empty: Story = {
	args: { messages: [] },
};
