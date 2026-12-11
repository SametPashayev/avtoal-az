export function formatPrice(num) {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return '0 AZN';
  return `${Number(num).toLocaleString('az-AZ').replace(/,/g, ' ')} AZN`;
}

export function formatMileage(km) {
  if (km === null || km === undefined || Number.isNaN(Number(km))) return '0 km';
  return `${Number(km).toLocaleString('az-AZ').replace(/,/g, ' ')} km`;
}

export function calculateMonthly(price, downPayment, months = 36, annualRate = 0.16) {
  const principal = Math.max(0, Number(price) - Number(downPayment));
  if (principal === 0) return 0;
  const r = annualRate / 12;
  return Math.round((principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1));
}

export async function downloadInstagramCard(car) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');

  // Black background
  ctx.fillStyle = '#0A0D14';
  ctx.fillRect(0, 0, 1080, 1350);

  // Top blue & orange accent bar
  ctx.fillStyle = '#0057FF';
  ctx.fillRect(0, 0, 720, 14);
  ctx.fillStyle = '#FF6B00';
  ctx.fillRect(720, 0, 360, 14);

  // Brand header
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText('Avto', 60, 95);
  ctx.fillStyle = '#0057FF';
  ctx.fillText('Al', 175, 95);
  ctx.fillStyle = '#FF6B00';
  ctx.fillText('.az', 225, 95);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 26px sans-serif';
  ctx.fillText('ŞƏFFAF AVTOMOBİL BAZARI', 610, 92);

  // Load car image
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise((resolve) => {
    img.onload = resolve;
    img.onerror = resolve;
    img.src = car.image_url;
  });

  // White photo frame
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(50, 135, 980, 620, 28);
  ctx.fill();

  if (img.width > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(58, 143, 964, 604, 22);
    ctx.clip();
    const scale = Math.max(964 / img.width, 604 / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.drawImage(img, 58 + (964 - w) / 2, 143 + (604 - h) / 2, w, h);
    ctx.restore();
  }

  // Price pill (Orange)
  ctx.fillStyle = '#FF6B00';
  ctx.beginPath();
  ctx.roundRect(80, 660, 380, 76, 18);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(formatPrice(car.price), 108, 714);

  if (car.vin_verified) {
    ctx.fillStyle = '#0057FF';
    ctx.beginPath();
    ctx.roundRect(740, 165, 260, 54, 14);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('✓ VIN YOXLANILIB', 765, 200);
  }

  // White details panel
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(50, 790, 980, 490, 28);
  ctx.fill();

  ctx.fillStyle = '#0A0D14';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(`${car.year} ${car.brand} ${car.model}`, 95, 875);

  ctx.fillStyle = '#0057FF';
  ctx.font = '600 32px sans-serif';
  ctx.fillText(
    `${formatMileage(car.mileage)}  •  ${car.engine_volume}  •  ${car.transmission}`,
    95,
    935
  );

  // Spec boxes
  const specs = [
    ['Şəhər', car.city],
    ['Yanacaq', car.fuel_type],
    ['Vəziyyət', car.inspection_status],
    ['Aylıq təxmini', `~${formatPrice(car.monthly_payment)}/ay`],
  ];

  specs.forEach(([label, val], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 95 + col * 455;
    const y = 975 + row * 100;
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.roundRect(x, y, 430, 82, 16);
    ctx.fill();

    ctx.fillStyle = '#64748B';
    ctx.font = '600 22px sans-serif';
    ctx.fillText(label, x + 20, y + 32);

    ctx.fillStyle = '#0A0D14';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(String(val).slice(0, 24), x + 20, y + 66);
  });

  // Footer contact bar (Black)
  ctx.fillStyle = '#0A0D14';
  ctx.beginPath();
  ctx.roundRect(95, 1185, 890, 68, 16);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`📞 ${car.seller_phone}  —  ${car.seller_name}`, 125, 1230);

  const link = document.createElement('a');
  link.download = `avtoal-${car.brand.toLowerCase()}-${car.model.toLowerCase()}-${car.year}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
