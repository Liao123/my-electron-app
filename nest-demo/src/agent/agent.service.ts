import {
  Injectable,
  InternalServerErrorException,
  OnModuleInit,
} from "@nestjs/common";
import { MultiServerMCPClient } from "@langchain/mcp-adapters";
import { ChatOpenAI } from "@langchain/openai";
import { createDeepAgent } from "deepagents";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createDownloadStatusTool } from "./tools/download-status-tool";

function contentText(content: any) {
  if (Array.isArray(content)) {
    return content
      .filter((item) => item.type === "text")
      .map((item) => item.text)
      .join("\n");
  }

  return String(content ?? "");
}

@Injectable()
export class AgentService implements OnModuleInit {
  private agent: ReturnType<typeof createDeepAgent> | undefined;
  private history: Array<{ role: "user" | "assistant"; content: string }> = [];
  private status = { state: "starting", message: "正在连接 Agent" };

  onModuleInit() {
    // 先让 HTTP 服务可用，再在后台连接浏览器 MCP。
    this.createAgent()
      .then((agent) => {
        this.agent = agent;
        this.status = { state: "ready", message: "Agent 已连接" };
      })
      .catch((error) => {
        const message = error instanceof Error ? error.message : String(error);
        this.status = { state: "error", message };
      });
  }

  getStatus() {
    return this.status;
  }

  // 与 Agent 聊天
  async chat(message: string) {
    if (!this.agent) {
      throw new Error(this.status.message);
    }
    this.history.push({ role: "user", content: message });

    try {
      // Deep Agent 在这里根据提示词和 Skill，自行决定怎样调用 MCP 工具。
      const result = await this.agent.invoke({ messages: this.history });
      const answer = contentText(result.messages.at(-1)?.content);

      this.history.push({ role: "assistant", content: answer });
      return { answer };
    } catch (error) {
      this.history.pop();
      const message = error instanceof Error ? error.message : String(error);
      const detail = message.includes("undefined (reading 'message')")
        ? "模型接口没有返回 OpenAI 兼容的 JSON。请检查 OPENAI_BASE_URL 是否为 API 的 /v1 地址。"
        : message;
      console.error("Agent 调用失败:", detail);
      throw new InternalServerErrorException(detail);
    }
  }

  //创建 Deep Agent
  private async createAgent() {
    const client = new MultiServerMCPClient({
      browser: {
        transport: "stdio",
        command: "npx",
        args: [
          "--yes",
          "chrome-devtools-mcp@latest",
          "--browserUrl=http://127.0.0.1:9223",
        ],
      },
    });

    const browserTools = await client.getTools();
    const tools = [
      ...browserTools,
      createDownloadStatusTool(),
    ];
    const baseUrl = process.env.OPENAI_BASE_URL?.replace(/\/$/, "");
    const model = new ChatOpenAI({
      model: (process.env.MODEL ?? "openai:gpt-5.5").replace(/^openai:/, ""),
      configuration: baseUrl
        ? { baseURL: baseUrl.endsWith("/v1") ? baseUrl : `${baseUrl}/v1` }
        : undefined,
    });

    return createDeepAgent({
      model,
      tools,
      systemPrompt: this.readSkills(),
    });
  }

  //加载skills
  private readSkills() {
    const projectDir = join(process.cwd(), "..");
    const skillsDir = join(process.cwd(), "skills");
    //即时设计网站文档skill
    const playbook = readFileSync(
      join(projectDir, "docs", "js-design-agent-playbook.md"),
      "utf8",
    );
    //展开页面skill
    const pageList = readFileSync(join(skillsDir, "get-page-list.md"), "utf8");
    //聚焦skills
    const pageFocus = readFileSync(
      join(skillsDir, "select-page-and-focus.md"),
      "utf8",
    );
    const exportLayer = readFileSync(
      join(skillsDir, "export-selected-layer.md"),
      "utf8",
    );
    return `${playbook}\n\n${pageList}\n\n${pageFocus}\n\n${exportLayer}`;
  }
}
