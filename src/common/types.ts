export type AgentMessage = {
  type: 'text' | 'code';
  content: string;
}

export type Message = {
  type: 'user_prompt' | 'agent_response' | 'agent_info';
  payload: AgentMessage | string;
};