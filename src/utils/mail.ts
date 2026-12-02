import nodemailer, { Transporter } from "nodemailer";

export type RezervasyonMailBilgisi = {
  aliciEmail: string;
  misafirAdSoyad: string;
  rezervasyonId: number;
  odaNumarasi: string;
  odaTipi: string;
  girisTarihi: string;
  cikisTarihi: string;
  kisiSayisi: number;
};

let hazirTransporter: Transporter | null = null;
let etherealKullaniliyor = false;

const transporterGetir = async (): Promise<Transporter> => {
  if (hazirTransporter) return hazirTransporter;

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    hazirTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    etherealKullaniliyor = false;
    return hazirTransporter;
  }

  const testHesabi = await nodemailer.createTestAccount();
  hazirTransporter = nodemailer.createTransport({
    host: testHesabi.smtp.host,
    port: testHesabi.smtp.port,
    secure: testHesabi.smtp.secure,
    auth: {
      user: testHesabi.user,
      pass: testHesabi.pass,
    },
  });
  etherealKullaniliyor = true;
  return hazirTransporter;
};

export const rezervasyonOnayMailiGonder = async (bilgi: RezervasyonMailBilgisi) => {
  const transporter = await transporterGetir();
  const gonderen = process.env.SMTP_FROM || '"Otel Rezervasyon" <noreply@otel.com>';

  const konu = `Rezervasyon Onayı (#${bilgi.rezervasyonId})`;

  const metin = [
    `Merhaba ${bilgi.misafirAdSoyad},`,
    "",
    `#${bilgi.rezervasyonId} numaralı rezervasyonunuz onaylanmıştır.`,
    `Oda: ${bilgi.odaNumarasi} (${bilgi.odaTipi})`,
    `Giriş Tarihi: ${bilgi.girisTarihi}`,
    `Çıkış Tarihi: ${bilgi.cikisTarihi}`,
    `Kişi Sayısı: ${bilgi.kisiSayisi}`,
    "",
    "İyi konaklamalar dileriz.",
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px; color: #1f2937;">
      <h2 style="margin-top: 0; color: #1d4ed8;">Rezervasyonunuz Onaylandı</h2>
      <p>Merhaba <strong>${bilgi.misafirAdSoyad}</strong>,</p>
      <p><strong>#${bilgi.rezervasyonId}</strong> numaralı rezervasyonunuz başarıyla oluşturulmuştur. Detaylar aşağıdadır:</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Oda</td>
          <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;"><strong>Oda ${bilgi.odaNumarasi}</strong> (${bilgi.odaTipi})</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Giriş Tarihi</td>
          <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${bilgi.girisTarihi}</td>
        </tr>
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; color: #6b7280;">Çıkış Tarihi</td>
          <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${bilgi.cikisTarihi}</td>
        </tr>
        <tr>
          <td style="padding: 8px; color: #6b7280;">Kişi Sayısı</td>
          <td style="padding: 8px;">${bilgi.kisiSayisi}</td>
        </tr>
      </table>
      <p style="margin-bottom: 0; color: #6b7280; font-size: 13px;">Bizi tercih ettiğiniz için teşekkür eder, iyi konaklamalar dileriz.</p>
    </div>
  `;

  const sonuc = await transporter.sendMail({
    from: gonderen,
    to: bilgi.aliciEmail,
    subject: konu,
    text: metin,
    html,
  });

  if (etherealKullaniliyor) {
    const onizlemeUrl = nodemailer.getTestMessageUrl(sonuc);
    if (onizlemeUrl) {
      console.log(`[Mail] Rezervasyon #${bilgi.rezervasyonId} onay e-postası önizleme: ${onizlemeUrl}`);
    }
  }
};