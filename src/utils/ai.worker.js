import { pipeline, env } from '@xenova/transformers';

// Skip local model check (fetch from cloud first time, then cache in IDB)
env.allowLocalModels = false;

class AIProcessor {
    static instance = null;
    static pipeline = null;

    static async getInstance(progress_callback = null) {
        if (this.instance === null) {
            // Using a very small, quantized model for fast browser performance
            // Xenova/LaMini-Flan-T5-77M is only ~150MB
            this.pipeline = await pipeline('text2text-generation', 'Xenova/LaMini-Flan-T5-77M', { progress_callback });
            this.instance = this;
        }
        return this.pipeline;
    }
}

self.addEventListener('message', async (event) => {
    const { text, type } = event.data;

    if (type === 'load') {
        try {
            await AIProcessor.getInstance((p) => {
                self.postMessage({ status: 'progress', progress: p });
            });
            self.postMessage({ status: 'ready' });
        } catch (err) {
            self.postMessage({ status: 'error', error: err.message });
        }
        return;
    }

    if (type === 'generate') {
        try {
            const generator = await AIProcessor.getInstance();
            
            // Medical context prompt engineering
            const prompt = `Context: This is a secure medical assistant for BlockHealth. Provide a concise, professional medical insight based on this query. If it's a request for analysis, explain the medical significance. Query: ${text}`;
            
            const output = await generator(prompt, {
                max_new_tokens: 100,
                temperature: 0.7,
                repetition_penalty: 1.2,
            });

            self.postMessage({
                status: 'complete',
                output: output[0].generated_text
            });
        } catch (err) {
            self.postMessage({ status: 'error', error: err.message });
        }
    }
});
