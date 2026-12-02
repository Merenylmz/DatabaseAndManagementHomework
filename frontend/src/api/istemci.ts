import axios from 'axios'
import { OTURUM_KAPANDI_OLAYI, oturumuTemizle, tokenAl } from '../oturum/oturum'

// Backend'in her cevabı bu biçimde gelir (src/utils/ApiResponse.ts)
export type ApiCevap<T> = {
  success: boolean
  message: string
  data?: T
  errors?: { field: string; message: string }[]
}

// Bütün sayfalar backend'e bu nesne üzerinden istek atar
const api = axios.create({
  baseURL: '/api',
})

// Her istekten önce çalışır: giriş yapılmışsa token'ı ekler
api.interceptors.request.use((ayar) => {
  const token = tokenAl()
  if (token) ayar.headers.Authorization = `Bearer ${token}`
  return ayar
})

// Token gönderildiği hâlde 401 geldiyse token geçersizdir, oturum kapatılır.
// Token'sız 401 (ör. yanlış şifre) oturumu etkilemez.
api.interceptors.response.use(
  (cevap) => cevap,
  (hata) => {
    if (axios.isAxiosError(hata) && hata.response?.status === 401 && hata.config?.headers?.Authorization) {
      oturumuTemizle()
      window.dispatchEvent(new Event(OTURUM_KAPANDI_OLAYI))
    }
    return Promise.reject(hata)
  },
)

const SUNUCU_HATASI = 'Sunucuda beklenmeyen bir hata oluştu, lütfen tekrar deneyin'

// Veritabanının ham hata metni (ör. "Invalid `prisma.oda.create()` invocation...") kullanıcıya gösterilmez.
// Böyle metinler çok satırlı olur ve içinde dosya yolları geçer.
const icHataMi = (mesaj: string) => mesaj.includes('\n') || mesaj.toLowerCase().includes('prisma')

// Backend'in gönderdiği hata mesajını alır, yoksa genel bir mesaj döner
export const hataMesaji = (hata: unknown): string => {
  if (axios.isAxiosError<ApiCevap<unknown>>(hata)) {
    if (!hata.response) return 'Sunucuya ulaşılamadı, internet bağlantınızı ya da sunucunun açık olduğunu kontrol edin'
    if (hata.response.status >= 500) return SUNUCU_HATASI

    const cevap = hata.response.data
    // Form doğrulama hatasında asıl bilgi errors listesindedir, "Validation error" yazısı yerine onları gösteriyoruz
    if (cevap?.errors?.length) return cevap.errors.map((e) => e.message).join(', ')
    if (cevap?.message) return icHataMi(cevap.message) ? SUNUCU_HATASI : cevap.message
  }
  return 'Beklenmeyen bir hata oluştu'
}

export default api
