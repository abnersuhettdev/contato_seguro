import { app } from './app';
import { env } from './config/env';

if (!env.GROQ_API_KEY && env.LLM_PROVIDER === 'groq') {
  // eslint-disable-next-line no-console
  console.warn(
    '[startup] GROQ_API_KEY não configurada — classificação via IA desativada, fallback por palavras-chave ativo',
  );
}

app.listen(env.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Server running on port ${env.PORT}`);
});
