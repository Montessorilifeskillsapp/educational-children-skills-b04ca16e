export const purchaseSafeguards = {
  "en": {
    "checkout": "Access begins after purchase. Accepting these Terms does not waive applicable statutory withdrawal rights, including an applicable 14-day EU/UK right. Our 30-day guarantee covers web purchases in addition to your legal rights.",
    "rightsLink": "Withdrawal and refund rights",
    "gate": {
      "title": "For adults",
      "description": "Please ask an adult to continue.",
      "question": "What is {{a}} × {{b}}?",
      "answer": "Answer",
      "continue": "Continue",
      "cancel": "Stay here",
      "error": "That answer does not match. Please ask an adult."
    }
  },
  "es": {
    "checkout": "El acceso comienza después de la compra. Aceptar estos términos no supone renunciar a los derechos legales de desistimiento aplicables, incluido un derecho de 14 días en la UE o el Reino Unido cuando corresponda. Nuestra garantía de 30 días cubre las compras web además de tus derechos legales.",
    "rightsLink": "Derechos de desistimiento y reembolso",
    "gate": {
      "title": "Para adultos",
      "description": "Pide a una persona adulta que continúe.",
      "question": "¿Cuánto es {{a}} × {{b}}?",
      "answer": "Respuesta",
      "continue": "Continuar",
      "cancel": "Quedarme aquí",
      "error": "La respuesta no coincide. Pide ayuda a una persona adulta."
    }
  },
  "de": {
    "checkout": "Der Zugang beginnt nach dem Kauf. Ihre Zustimmung zu diesen Bedingungen verzichtet nicht auf geltende gesetzliche Widerrufsrechte, einschließlich eines gegebenenfalls geltenden 14-tägigen Rechts in der EU oder im Vereinigten Königreich. Unsere 30-tägige Garantie gilt für Webkäufe zusätzlich zu Ihren gesetzlichen Rechten.",
    "rightsLink": "Widerrufs- und Erstattungsrechte",
    "gate": {
      "title": "Für Erwachsene",
      "description": "Bitten Sie einen Erwachsenen, fortzufahren.",
      "question": "Wie viel ist {{a}} × {{b}}?",
      "answer": "Antwort",
      "continue": "Weiter",
      "cancel": "Hier bleiben",
      "error": "Diese Antwort stimmt nicht. Bitten Sie einen Erwachsenen um Hilfe."
    }
  },
  "zh": {
    "checkout": "购买后开始提供访问。接受本条款不意味着放弃适用的法定撤回权，包括适用时欧盟或英国的 14 天权利。我们的 30 天保证适用于网页购买，是法定权利的补充。",
    "rightsLink": "撤回与退款权利",
    "gate": {
      "title": "供成人使用",
      "description": "请让成人继续。",
      "question": "{{a}} × {{b}} 等于多少？",
      "answer": "答案",
      "continue": "继续",
      "cancel": "留在这里",
      "error": "答案不正确。请让成人帮忙。"
    }
  },
  "sw": {
    "checkout": "Ufikiaji huanza baada ya ununuzi. Kukubali masharti haya hakuondoi haki za kisheria za kujiondoa zinazotumika, ikijumuisha haki ya siku 14 ya EU/Ufalme wa Muungano inapohusika. Dhamana yetu ya siku 30 inalinda ununuzi wa wavuti pamoja na haki zako za kisheria.",
    "rightsLink": "Haki za kujiondoa na kurejeshewa pesa",
    "gate": {
      "title": "Kwa watu wazima",
      "description": "Tafadhali mwombe mtu mzima aendelee.",
      "question": "{{a}} × {{b}} ni ngapi?",
      "answer": "Jibu",
      "continue": "Endelea",
      "cancel": "Baki hapa",
      "error": "Jibu hilo halilingani. Tafadhali mwombe mtu mzima."
    }
  },
  "hi": {
    "checkout": "खरीद के बाद पहुँच शुरू होती है। ये शर्तें स्वीकार करने से लागू कानूनी रूप से हटने के अधिकार का त्याग नहीं होता, जिसमें लागू होने पर EU/यूनाइटेड किंगडम का 14 दिन का अधिकार भी शामिल है। हमारी 30 दिन की गारंटी वेब खरीद पर आपके कानूनी अधिकारों के अतिरिक्त लागू है।",
    "rightsLink": "अनुबंध से हटने और धनवापसी के अधिकार",
    "gate": {
      "title": "वयस्कों के लिए",
      "description": "कृपया किसी वयस्क से आगे बढ़ने को कहें।",
      "question": "{{a}} × {{b}} कितना है?",
      "answer": "उत्तर",
      "continue": "आगे बढ़ें",
      "cancel": "यहीं रहें",
      "error": "उत्तर सही नहीं है। कृपया किसी वयस्क से मदद माँगें।"
    }
  }
} as const;

export function safeguardsFor(language: string) {
  const key = language.slice(0, 2);
  return purchaseSafeguards[key as keyof typeof purchaseSafeguards] ?? purchaseSafeguards.en;
}
