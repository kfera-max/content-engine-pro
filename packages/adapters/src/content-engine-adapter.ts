// Content Engine specific adapter
import { BaseAdapter } from './base-adapter';
import { ContentEnginePropsSchema } from '@packages/contracts';

export class ContentEngineAdapter extends BaseAdapter {
  async transform(): Promise<any> {
    const result = await super.transform('content-engine', ContentEnginePropsSchema);

    // Content Engine 특화 변환
    result.code = result.code.replace(
      'import { generateContent }',
      'import { generateContent } from "@services/gemini/contentEngine"'
    );

    return result;
  }
}
