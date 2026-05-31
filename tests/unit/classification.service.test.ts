import { TicketChannel, TicketPriority } from '@prisma/client';

import { classifyTicket } from '../../src/services/keyword-classification.service';

describe('classifyTicket — classificador por palavras-chave', () => {
  it.each([
    { desc: 'OUVIDORIA', input: 'Quero denunciar fraude', channel: TicketChannel.OUVIDORIA, priority: TicketPriority.HIGH },
    { desc: 'SUPORTE_TECNICO', input: 'Erro ao acessar sistema', channel: TicketChannel.SUPORTE_TECNICO, priority: TicketPriority.MEDIUM },
    { desc: 'FINANCEIRO', input: 'Solicito reembolso', channel: TicketChannel.FINANCEIRO, priority: TicketPriority.MEDIUM },
    { desc: 'SAC', input: 'Preciso de ajuda', channel: TicketChannel.SAC, priority: TicketPriority.LOW },
    { desc: 'FORA_DO_ESCOPO', input: 'abc', channel: TicketChannel.FORA_DO_ESCOPO, priority: TicketPriority.LOW },
  ])('deve classificar como $desc', ({ input, channel, priority }) => {
    const result = classifyTicket(input);
    expect(result.channel).toBe(channel);
    expect(result.priority).toBe(priority);
  });

  it('deve normalizar acentos antes de comparar', () => {
    const result = classifyTicket('Quero fazer uma denúncia de fraude');
    expect(result.channel).toBe(TicketChannel.OUVIDORIA);
  });

  it('deve ser case-insensitive', () => {
    const result = classifyTicket('QUERO DENUNCIAR FRAUDE NO SISTEMA');
    expect(result.channel).toBe(TicketChannel.OUVIDORIA);
  });
});
