import anthropic from '@lobehub/icons-static-svg/icons/anthropic.svg';
import microsoft from '@lobehub/icons-static-svg/icons/microsoft-color.svg';
import nvidia from '@lobehub/icons-static-svg/icons/nvidia.svg';
import meta from '@lobehub/icons-static-svg/icons/meta.svg';
import openai from '@lobehub/icons-static-svg/icons/openai.svg';
import deepmind from '@lobehub/icons-static-svg/icons/deepmind.svg';
import huggingface from '@lobehub/icons-static-svg/icons/huggingface-color.svg';
import deepseek from '@lobehub/icons-static-svg/icons/deepseek.svg';
import mistral from '@lobehub/icons-static-svg/icons/mistral-color.svg';

// Pass ink, edge, highlight and strap colors.
export const palette = {
  anthropic: ['d97757', 'a84a2c', 'ffd9c4', 'c2552f'],
  microsoft: ['ffffff', 'c9d3e2', 'dbe6f5', '0067b8'],
  nvidia: ['76b900', '3f6b00', 'd9ff7a', '4c8200'],
  meta: ['0866ff', '0436a0', 'a9cdff', '0866ff'],
  openai: ['0d0d0f', '2c2d33', 'ffffff', '0d0d0f'],
  'google-deepmind': ['4285f4', '1f5fd0', 'b9d4ff', '2f6df0'],
  'hugging-face': ['ffd21e', 'ff9d0b', 'fff3b8', 'b86a00'],
  deepseek: ['4d6bfe', '1d2fae', 'c5ceff', '3f5af0'],
  mistral: ['fff0cc', 'f0c27a', 'ffd58a', 'd94300'],
};

export const labs = [
  {
    id: 'anthropic',
    name: 'Anthropic',
    svg: anthropic,
    items: [
      'Claude Cookbooks',
      'Claude Opus 5.5 System Card',
      'Claude Sonnet 5.5 System Card',
      'The Components of Agent Memory',
      'Introducing Contextual Retrieval',
      'Building Strong Safety Evaluations',
      'Claude Opus 5.6 & Sonnet 5.6 System Card',
      'Building Effective Agents',
    ],
  },
  {
    id: 'microsoft',
    name: 'Microsoft',
    svg: microsoft,
    items: [
      'Phi-4 Technical Report',
      'Phi-4-reasoning-vision-15B Technical Report',
      'LoRA: Low-Rank Adaptation of Large Language Models',
      'Phi-4-reasoning Technical Report',
      'Microsoft Phi Cookbook',
    ],
  },
  {
    id: 'nvidia',
    name: 'NVIDIA',
    svg: nvidia,
    items: [
      'Nemotron-4 340B Technical Report',
      'Dory 2.0 4B: A Looped Language Model That Teaches Itself',
      'How to Build a Safer Autonomous Agent with OpenClaw',
      'An Even Easier Introduction to CUDA',
      'CUDA C++ Best Practices Guide',
      'Mastering LLM Techniques: Inference Optimization',
      'NVIDIA Nemotron 3.5 Super and Lightning Technical Report',
      'Ground Agents in Business Context with NVIDIA Auto-Ontology',
    ],
  },
  {
    id: 'meta',
    name: 'Meta',
    svg: meta,
    items: [
      'Llama 2: Open Foundation and Fine-Tuned Chat Models',
      'Llama 4: Native Multimodal MoE Models',
      'Muse Glimmer 30B: An On-Device Agentic Model',
      'Llama Prompt Engineering How-to Guide',
      'Scaling How We Build and Test Our Most Advanced AI',
      'The Llama 3 Herd of Models',
      'Introducing Muse Spark 1.1',
      'Byte Latent Transformer: Patches Scale Better Than Tokens',
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    svg: openai,
    items: [
      'Prompting',
      'MCP servers',
      'GPT-5 System Card',
      'Codex Prompting Guide',
      'Safety Best Practices',
      'Function Calling Guide',
      'Vector Embeddings Guide',
      'Retrieval',
    ],
  },
  {
    id: 'google-deepmind',
    name: 'Google DeepMind',
    svg: deepmind,
    items: [
      'Thought signatures',
      'Gemma 4 Technical Report',
      'Agent Hooks (Gemini API)',
      'Google Gemini API Cookbook',
      'Gemini 3.8 Flash Model Card',
      'JAX Guide (Google & Kaggle)',
      'Agents Overview (Gemini API)',
      'Gemma 3 Technical Report',
    ],
  },
  {
    id: 'hugging-face',
    name: 'Hugging Face',
    svg: huggingface,
    items: [
      'Hugging Face Open-Source AI Cookbook',
      'Chat templates',
      'RAG Evaluation with LLM-as-a-Judge Cookbook',
      'A Curriculum for Post-Training Agents',
      'The Smol Training Playbook',
      'Big Model Inference',
      'SmolLM3: smol, multilingual, long-context reasoner',
      'Advanced RAG on Hugging Face Documentation using LangChain',
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    svg: deepseek,
    items: [
      'DeepSeek-V3 Technical Report',
      'Context Caching',
      'Multi-Round Conversation Guide',
      'FIM Completion (Beta)',
      'DeepSeek Thinking Mode Guide',
      'JSON Output',
      'Tool Calls',
    ],
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    svg: mistral,
    items: [
      'Magistral',
      'Pixtral 12B',
      'Mixtral of Experts',
      'Moderation & Guardrailing',
      'Introducing Mistral Large 4',
      'Mistral AI Official Cookbook',
      'Function Calling and Tool Use Guide',
      'Mistral 7B',
    ],
  },
];
