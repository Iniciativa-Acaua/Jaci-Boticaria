export const STORE = {
  phoneLabel: "(84) 99999-9999",
  // Só números, com 55 + DDD. Usado no link do WhatsApp
  whatsapp: "5584999999999",
  email: "contato@essencia.com.br",
  hours: "Seg a Sex: 8h às 18h",
};

export const SUBJECTS = [
  "Dúvida sobre produtos",
  "Pedido e entrega",
  "Trocas e devoluções",
  "Parcerias",
  "Outro assunto",
] as const;

// Ajuste as respostas ao que a loja realmente pratica
export const FAQ = [
  {
    q: "Qual é o prazo de entrega?",
    a: "O prazo depende do seu CEP e é calculado no carrinho, antes de você finalizar a compra. Depois do envio, você acompanha o pedido em Minha conta.",
  },
  {
    q: "Como funciona o frete grátis?",
    a: "Estamos com frete grátis para todo o Brasil. A condição aparece no carrinho e no checkout.",
  },
  {
    q: "Posso trocar ou devolver um produto?",
    a: "Sim. Compras feitas pela internet podem ser devolvidas em até 7 dias após o recebimento. Para trocas, fale com a gente informando o número do pedido.",
  },
  {
    q: "Quais são as formas de pagamento?",
    a: "Aceitamos Pix, cartão de crédito (parcelamento em até 12x) e boleto.",
  },
  {
    q: "Como uso um cupom de desconto?",
    a: "Adicione o código em Minha conta > Meus cupons, ou digite no checkout. Cada cupom tem validade e limite de usos.",
  },
];

// Dados que vão do servidor para os componentes do navegador (caixa de entrada)
export type MessageDTO = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string; // ISO
};