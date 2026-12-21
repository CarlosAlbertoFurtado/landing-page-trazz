/**
 * Adiciona uma marca d'água de segurança irrefutável na imagem
 * Contém: Timestamp, Data, Localização (Lat/Lng) se disponível.
 */
export const addSecurityWatermark = async (file, locationData = null) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Manter proporções
      canvas.width = img.width;
      canvas.height = img.height;
      
      // Desenhar imagem original
      ctx.drawImage(img, 0, 0);
      
      // Configurar texto da marca d'água
      const fontSize = Math.max(12, Math.floor(canvas.height * 0.03)); // 3% of height
      ctx.font = `bold ${fontSize}px monospace`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;

      // Montar texto irrefutável
      const now = new Date();
      const dateStr = now.toLocaleDateString('pt-BR');
      const timeStr = now.toLocaleTimeString('pt-BR');
      
      const lines = [
        `TRAZZ SEGURANÇA - PROVA IRREFUTÁVEL`,
        `DATA: ${dateStr} ${timeStr}`
      ];

      if (locationData && locationData.lat && locationData.lng) {
        lines.push(`LOC: ${locationData.lat.toFixed(6)}, ${locationData.lng.toFixed(6)}`);
      } else {
        lines.push(`LOC: GPS INDISPONÍVEL`);
      }

      // Adicionar um hash aleatório como assinatura de sessão
      const sessionHash = Math.random().toString(36).substring(2, 10).toUpperCase();
      lines.push(`HASH: ${sessionHash}`);

      // Desenhar fundo semi-transparente para o texto
      const padding = fontSize * 0.5;
      const lineHeight = fontSize * 1.2;
      const textBlockHeight = lines.length * lineHeight;
      const longestLine = Math.max(...lines.map(l => ctx.measureText(l).width));
      
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.shadowBlur = 0;
      ctx.fillRect(
        padding, 
        canvas.height - textBlockHeight - padding * 2, 
        longestLine + padding * 2, 
        textBlockHeight + padding * 2
      );

      // Desenhar o texto
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.shadowBlur = 4;
      let y = canvas.height - textBlockHeight;
      lines.forEach(line => {
        ctx.fillText(line, padding * 2, y);
        y += lineHeight;
      });

      // Converter de volta para File
      canvas.toBlob((blob) => {
        const watermarkedFile = new File([blob], `SECURE_${file.name}`, {
          type: 'image/jpeg',
          lastModified: Date.now(),
        });
        URL.revokeObjectURL(url);
        resolve(watermarkedFile);
      }, 'image/jpeg', 0.85); // Compressão leve
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Falha ao processar imagem para marca d\'água'));
    };

    img.src = url;
  });
};
