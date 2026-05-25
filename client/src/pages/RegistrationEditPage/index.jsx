import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ReceptionistRegistrationShell, SectionCard, StatusBadge } from '../ReceptionistRegistrationShared/ReceptionistRegistrationShell';
import { fetchRegistrationDetail, fetchRegistrationMeta, updateRegistration } from '../../api/registrations';

function RegistrationEditPage() {
  const navigate = useNavigate();
  const { registrationId } = useParams();
  const [record, setRecord] = useState(null);
  const [meta, setMeta] = useState({ schedules: [] });
  const [form, setForm] = useState(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      const [detail, metaResult] = await Promise.all([fetchRegistrationDetail(registrationId), fetchRegistrationMeta()]);

      if (!ignore) {
        setRecord(detail);
        setMeta(metaResult);
        setForm({
          customerName: detail.customerName,
          phone: detail.phone,
          email: detail.email,
          address: detail.address,
          paymentMethod: detail.paymentMethod,
          discount: detail.discount,
          certificateId: detail.certificateId,
          scheduleId: detail.scheduleId,
          note: detail.note || '',
        });
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [registrationId]);

  const visibleSchedules = useMemo(() => {
    if (!form?.certificateId) {
      return meta.schedules || [];
    }

    return (meta.schedules || []).filter((item) => item.certificateId === form.certificateId);
  }, [form?.certificateId, meta.schedules]);

  if (!record || !form) {
    return (
      <ReceptionistRegistrationShell
        activeTab="Chỉnh sửa"
        title={`Chỉnh sửa ${registrationId || ''}`}
        breadcrumbs={[
          { label: 'Trang chủ', to: '/home' },
          { label: 'Đăng ký', to: '/register' },
          { label: `Chỉnh sửa ${registrationId || ''}` },
        ]}
      >
        <section className="registration-table-card">
          <div className="registration-table-foot">
            <span>Đang tải dữ liệu chỉnh sửa...</span>
          </div>
        </section>
      </ReceptionistRegistrationShell>
    );
  }

  async function handleSave() {
    const updated = await updateRegistration(record.code, {
      customerName: form.customerName,
      phone: form.phone,
      email: form.email,
      address: form.address,
      paymentMethod: form.paymentMethod,
      discount: Number(form.discount || 0),
      certificateId: form.certificateId,
      scheduleId: form.scheduleId,
      note: form.note,
    });

    navigate(`/register/${updated.code}`);
  }

  return (
    <ReceptionistRegistrationShell
      activeTab="Chỉnh sửa"
      title={`Chỉnh sửa phiếu ${record.code}`}
      subtitle="Cập nhật thông tin còn thiếu hoặc chưa chính xác"
      titleBadge={{ label: record.status, className: 'warning' }}
      breadcrumbs={[
        { label: 'Trang chủ', to: '/home' },
        { label: 'Đăng ký', to: '/register' },
        { label: `Chỉnh sửa ${record.code}` },
      ]}
    >
      <div className="registration-warning-box">
        <strong>Phiếu cần cập nhật thông tin</strong>
        <ul>
          <li>Chưa nhập email khách hàng</li>
          <li>Chưa chọn lịch thi</li>
        </ul>
      </div>

      <div className="registration-form-grid two-column">
        <div className="registration-grid single-column">
          <SectionCard title="Thông tin khách hàng" icon="user">
            <div className="registration-type-option active" style={{ marginBottom: 14 }}>
              <div className="registration-type-option-copy">
                <strong>Khách tự do (Individual)</strong>
              </div>
            </div>

            <div className="registration-field-grid">
              <Field label="Mã khách hàng" value={record.customerCode} />
              <Field label="Họ và tên *" value={form.customerName} onChange={(value) => setForm((current) => ({ ...current, customerName: value }))} />
              <Field label="Số điện thoại *" value={form.phone} onChange={(value) => setForm((current) => ({ ...current, phone: value }))} />
              <Field
                label="Email"
                value={form.email}
                hint={!form.email ? 'Cần điền' : undefined}
                error={!form.email ? 'Email chưa được nhập' : undefined}
                onChange={(value) => setForm((current) => ({ ...current, email: value }))}
              />
              <Field label="Địa chỉ" value={form.address} full onChange={(value) => setForm((current) => ({ ...current, address: value }))} />
            </div>
          </SectionCard>

          <SectionCard title="Chứng chỉ và lịch thi" icon="calendar">
            <div className="registration-field-grid" style={{ marginBottom: 12 }}>
              <div className="registration-field">
                <label>Loại chứng chỉ</label>
                <select
                  className="registration-select"
                  value={form.certificateId}
                  onChange={(event) => setForm((current) => ({ ...current, certificateId: event.target.value, scheduleId: '' }))}
                >
                  {(meta.certificates || []).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
              <Field label="Đơn giá" value={record.unitPriceLabel} readOnly />
            </div>

            <div className="registration-field" style={{ marginBottom: 8 }}>
              <label>
                Lịch thi <span style={{ color: '#e25444' }}>*</span>
              </label>
            </div>

            <table className="registration-schedule-table">
              <thead>
                <tr>
                  <th />
                  <th>Mã lịch</th>
                  <th>Ngày thi</th>
                  <th>Giờ</th>
                  <th>Phòng</th>
                  <th>Còn chỗ</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {visibleSchedules.map((item) => (
                  <tr key={item.code}>
                    <td>
                      <button
                        type="button"
                        className="registration-schedule-radio-button"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            scheduleId: current.scheduleId === item.id ? '' : item.id,
                          }))
                        }
                      >
                        <span
                          className="registration-schedule-radio"
                          style={form.scheduleId === item.id ? { borderColor: '#446cbc', background: '#edf3ff' } : undefined}
                        />
                      </button>
                    </td>
                    <td className="registration-code-link">{item.code}</td>
                    <td>{item.date}</td>
                    <td>{item.time}</td>
                    <td>{item.room}</td>
                    <td>{item.seats}</td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </SectionCard>

          <SectionCard title="Thông tin thanh toán" icon="money">
            <div className="registration-field-grid">
              <div className="registration-field">
                <label>Phương thức TT</label>
                <select
                  className="registration-select"
                  value={form.paymentMethod}
                  onChange={(event) => setForm((current) => ({ ...current, paymentMethod: event.target.value }))}
                >
                  <option value="Tien mat">Tiền mặt</option>
                  <option value="Chuyen khoan">Chuyển khoản</option>
                </select>
              </div>
              <Field label="Chiết khấu (%)" value={String(form.discount)} onChange={(value) => setForm((current) => ({ ...current, discount: value }))} />
              <Field label="Mã hóa đơn" value="—" />
              <Field label="Tổng tiền" value={record.totalLabel} readOnly />
            </div>
          </SectionCard>

          <SectionCard title="Lý do chỉnh sửa" icon="edit">
            <div className="registration-field">
              <label>
                Lý do chỉnh sửa <span style={{ color: '#e25444' }}>*</span>
              </label>
              <textarea
                className="registration-textarea"
                style={{ minHeight: 72, paddingTop: 12 }}
                value={form.note}
                onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
              />
            </div>
          </SectionCard>
        </div>

        <div className="registration-grid single-column">
          <SectionCard title="Thông tin hiện tại" icon="info">
            <div className="registration-kv" style={{ gridTemplateColumns: '1fr' }}>
              <Kv label="Mã phiếu" value={record.code} monospace />
              <Kv label="Ngày tạo" value={record.createdAt} />
              <Kv label="Trạng thái" value={<StatusBadge status={record.status} />} />
              <Kv label="Người tạo" value={record.createdBy} />
              <Kv label="Người đăng ký" value={record.customerName} />
              <Kv label="SĐT" value={record.phone} />
            </div>
          </SectionCard>

          <SectionCard title="Thay đổi đang thực hiện">
            <div className="registration-change-summary">
              <div className="registration-change-item">
                <span>Email</span>
                <strong>{form.email || 'Chưa có'}</strong>
              </div>
              <div className="registration-change-item">
                <span>Lịch thi</span>
                <strong>{form.scheduleId || 'Chưa chọn'}</strong>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>

      <div className="registration-edit-actions fixed">
        <div className="registration-action-group">
          <button className="registration-button" type="button">
            Hủy chỉnh sửa
          </button>
          <button className="registration-button danger" type="button">
            Hủy phiếu đăng ký
          </button>
        </div>
        <div className="registration-action-group">
          <button className="registration-button" type="button">
            Lưu và quay lại
          </button>
          <button className="registration-button primary" type="button" onClick={handleSave}>
            Lưu thay đổi
          </button>
        </div>
      </div>
    </ReceptionistRegistrationShell>
  );
}

function Field({ label, value, hint, error, full = false, onChange, readOnly = false }) {
  return (
    <div className={`registration-field ${full ? 'full' : ''}`}>
      <label>{label}</label>
      <input className={`registration-input ${error ? 'error' : ''}`} value={value} readOnly={readOnly} onChange={(event) => onChange?.(event.target.value)} />
      {hint ? <small>{hint}</small> : null}
      {error ? <small className="error">{error}</small> : null}
    </div>
  );
}

function Kv({ label, monospace = false, value }) {
  return (
    <div className="registration-kv-block">
      <label>{label}</label>
      {typeof value === 'string' ? <p className={monospace ? 'registration-code-link' : ''}>{value}</p> : value}
    </div>
  );
}

export default RegistrationEditPage;
