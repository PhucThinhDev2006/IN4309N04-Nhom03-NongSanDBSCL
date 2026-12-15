import { useState } from 'react';
import { motion } from 'motion/react';
import { Award, Building2, CheckCircle2, PlusCircle } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { CERT_TYPES, MEKONG_PROVINCES } from '../../lib/format';
import { motionTokens } from '../../lib/motionTokens';

/* UI 11 — Hồ sơ HTX, Chứng nhận & Đăng ký Sản phẩm mới */
export function CoopProductsPage() {
  // Coop profile form
  const [coopName, setCoopName] = useState('');
  const [province, setProvince] = useState(6); // Đồng Tháp mặc định
  const [address, setAddress] = useState('');

  // New product + cert form
  const [prodName, setProdName] = useState('');
  const [unitPrice, setUnitPrice] = useState('65000');
  const [unit, setUnit] = useState('kg');
  const [certType, setCertType] = useState(1);
  const [certNumber, setCertNumber] = useState('');
  const [expiresAt, setExpiresAt] = useState('2027-12-31');
  const [documentUrl, setDocumentUrl] = useState('/uploads/certs/chung-nhan.pdf');

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSaveCoop = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setError(null);
    try {
      await api.put('/api/cooperatives/me', {
        name: coopName.trim(),
        province,
        address: address.trim(),
      });
      setMsg('Đã lưu hồ sơ Hợp tác xã thành công.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setError(null);
    try {
      const { data } = await api.post<{ productId: string }>('/api/cooperatives/me/products', {
        name: prodName.trim(),
        unitPrice: Number(unitPrice),
        unit: unit.trim(),
        certType,
        certificateNumber: certNumber.trim(),
        expiresAt,
        documentUrl: documentUrl.trim(),
      });
      setMsg(`Đã gửi duyệt nông sản "${prodName}" (Mã: ${data.productId.slice(0, 8).toUpperCase()}). Nhân viên kiểm duyệt sẽ xét duyệt chứng nhận sớm nhất.`);
      setProdName('');
      setCertNumber('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Hồ sơ &amp; Danh mục</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink">Hồ sơ Hợp tác xã &amp; Đăng bán nông sản</h1>
      </div>

      {msg && (
        <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {msg}
        </p>
      )}
      {error && <p className="rounded-xl bg-recall-soft px-4 py-3 text-sm font-medium text-recall">{error}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Coop Profile */}
        <motion.form
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={motionTokens.spring.smooth}
          onSubmit={handleSaveCoop}
          className="h-fit space-y-4 rounded-2xl border border-hairline bg-surface p-6 lg:col-span-5"
        >
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-ink">
            <Building2 className="h-5 w-5 text-primary" /> Thông tin Hợp tác xã
          </h2>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Tên Hợp tác xã / Nhà vườn</label>
            <input
              type="text"
              required
              value={coopName}
              onChange={(e) => setCoopName(e.target.value)}
              placeholder="HTX Nông sản Sạch Cao Lãnh"
              className="h-11 w-full rounded-xl border border-hairline px-3.5 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Tỉnh / Thành ĐBSCL</label>
            <select
              value={province}
              onChange={(e) => setProvince(Number(e.target.value))}
              className="h-11 w-full rounded-xl border border-hairline bg-surface px-3.5 text-sm outline-none focus:border-primary"
            >
              {MEKONG_PROVINCES.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Địa chỉ vùng trồng</label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Xã Mỹ Xương, Huyện Cao Lãnh, Đồng Tháp"
              className="h-11 w-full rounded-xl border border-hairline px-3.5 text-sm outline-none focus:border-primary"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="h-11 w-full rounded-xl border border-primary bg-primary-soft text-sm font-semibold text-primary transition hover:bg-primary hover:text-white disabled:opacity-50"
          >
            Cập nhật hồ sơ HTX
          </button>
        </motion.form>

        {/* Register Product + Certification */}
        <motion.form
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={motionTokens.spring.smooth}
          onSubmit={handleCreateProduct}
          className="space-y-4 rounded-2xl border border-hairline bg-surface p-6 lg:col-span-7"
        >
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-ink">
            <Award className="h-5 w-5 text-primary" /> Đăng ký nông sản mới &amp; nộp chứng nhận
          </h2>
          <p className="text-xs text-slate-muted">
            Sản phẩm mới sẽ ở trạng thái Chờ duyệt cho đến khi Nhân viên kiểm duyệt xác nhận chứng nhận còn hiệu lực.
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-ink">Tên nông sản</label>
              <input
                type="text"
                required
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="VD: Sầu Riêng Ri6 Chợ Lách loại 1"
                className="h-11 w-full rounded-xl border border-hairline px-3.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Giá bán (VNĐ)</label>
              <input
                type="number"
                min={1000}
                required
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="h-11 w-full rounded-xl border border-hairline px-3.5 font-mono text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Đơn vị tính</label>
              <input
                type="text"
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="kg / thùng / túi 5kg"
                className="h-11 w-full rounded-xl border border-hairline px-3.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Loại chứng nhận</label>
              <select
                value={certType}
                onChange={(e) => setCertType(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-hairline bg-surface px-3.5 text-sm outline-none focus:border-primary"
              >
                {CERT_TYPES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Số giấy chứng nhận</label>
              <input
                type="text"
                required
                value={certNumber}
                onChange={(e) => setCertNumber(e.target.value)}
                placeholder="VG-BT-2026-088"
                className="h-11 w-full rounded-xl border border-hairline px-3.5 font-mono text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Ngày hết hạn chứng nhận</label>
              <input
                type="date"
                required
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="h-11 w-full rounded-xl border border-hairline px-3.5 font-mono text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Đường dẫn hồ sơ chứng nhận</label>
              <input
                type="text"
                required
                value={documentUrl}
                onChange={(e) => setDocumentUrl(e.target.value)}
                className="h-11 w-full rounded-xl border border-hairline px-3.5 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50"
          >
            <PlusCircle className="h-4 w-4" /> Gửi đăng ký &amp; chờ kiểm duyệt
          </button>
        </motion.form>
      </div>
    </div>
  );
}
