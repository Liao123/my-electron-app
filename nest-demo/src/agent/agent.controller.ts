import { Body, Controller, Get, Post } from "@nestjs/common";

import { AgentService } from "./agent.service";

@Controller("agent")
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

  @Get("status")
  status() {
    return this.agentService.getStatus();
  }

  // POST /agent/chat，前端发送 { "message": "读取页面列表" }。
  @Post("chat")
  chat(@Body("message") message: string) {
    return this.agentService.chat(message);
  }
}
