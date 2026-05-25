import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ReceptionistRegistrationShell, AppIcon, SectionCard, StatusBadge } from '../ReceptionistRegistrationShared/ReceptionistRegistrationShell';
import { createRegistration, fetchRegistrationMeta } from '../../api/registrations';

const wizardSteps = ['Loại khách hàng', 'Thí sinh', 'Chứng chỉ và lịch thi', 'Thanh toán', 'Xác nhận'];

function RegistrationCreatePage() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [currentStep, setCurrentStep] = useState(1);
  const [meta, setMeta] = useState({ certificates: [], schedules: [] });
  const [form, setForm] = useState({
    customerType: 'Khach tu do',
    customerName: '',
    phone: '',
    email: '',
    address: '',
    sameAsCandidate: true,
    candidates: [{ name: '', birthday: '', gender: 'Nam', phone: '', email: '' }],
    certificateId: '',
    scheduleId: '',
    paymentMethod: 'Tien mat',
    discount: 0,
    note: '',
  });

  useEffect(() => {
    let ignore = false;

    async function load() {
      const result = await fetchRegistrationMeta();
      if (!ignore) {
        setMeta(result);
        setForm((current) => ({
          ...current,
          certificateId: current.certificateId || result.certificates?.[0]?.id || '',
        }));
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, []);

  const selectedCertificate = useMemo(
    () => meta.certificates.find((item) => item.id === form.certificateId) || null,
    [form.certificateId, meta.certificates]
  );

  const visibleSchedules = useMemo(
    () => meta.schedules.filter((item) => item.certificateId === form.certificateId),
    [form.certificateId, meta.schedules]
  );

  const selectedSchedule = useMemo(
    () => meta.schedules.find((item) => item.id === form.scheduleId) || null,
    [form.scheduleId, meta.schedules]
  );

  const candidates = useMemo(() => {
    if (!form.sameAsCandidate) {
      return form.candidates;
    }

    return [
      {
        name: form.customerName,
        birthday: form.candidates[0]?.birthday || '',
        gender: form.candidates[0]?.gender || 'Nam',
        phone: form.phone,
        email: form.email,
      },
    ];
  }, [form.candidates, form.customerName, form.email, form.phone, form.sameAsCandidate]);

  const total = (selectedCertificate?.price || 0) * Math.max(1, candidates.length);
  const afterDiscount = Math.round(total * (1 - Number(form.discount || 0) / 100));

  function updateCandidate(index, key, value) {
    setForm((current) => {
      const nextCandidates = [...current.candidates];
      nextCandidates[index] = {
        ...nextCandidates[index],
        [key]: value,
      };

      return {
        ...current,
        candidates: nextCandidates,
      };
    });
  }

  function handleNext() {
    setCurrentStep((value) => Math.min(5, value + 1));
  }

  async function handleCreate() {
    const created = await createRegistration({
      customerType: form.customerType,
      customerName: form.customerName || 'Khách hàng mới',
      company: form.customerType === 'Khach don vi' ? 'Đơn vị mới' : 'Không',
      phone: form.phone,
      email: form.email,
      address: form.address,
      candidates,
      certificateId: form.certificateId,
      scheduleId: form.scheduleId,
      paymentMethod: form.paymentMethod,
      discount: Number(form.discount || 0),
      note: form.note,
      createdBy: user.name || 'Nguyễn Thị Hường',
    });

    navigate(`/register/${created.code}`);
  }

  return (
    <ReceptionistRegistrationShell
      activeTab="Tạo mới"
      title="Tạo phiếu đăng ký"
      subtitle="Điền thông tin theo từng bước để hoàn tất đăng ký"
      breadcrumbs={[
        { label: 'Trang chủ', to: '/home' },
        { label: 'Đăng ký', to: '/register' },
        { label: 'Tạo phiếu đăng ký' },
      ]}
    >
      <section className="registration-wizard-steps">
        <div className="registration-wizard-track">
          {wizardSteps.map((step, index) => {
            const stepNumber = index + 1;
            const state = currentStep > stepNumber ? 'done' : currentStep === stepNumber ? 'active' : '';
            return (
              <div key={step} className={`registration-wizard-step ${state}`}>
                <div className="registration-wizard-dot">{currentStep > stepNumber ? <AppIcon name="check" /> : stepNumber}</div>
                <span>{step}</span>
              </div>
            );
          })}
        </div>
      </section>

      {currentStep === 1 ? <StepOne form={form} setForm={setForm} /> : null}
      {currentStep === 2 ? <StepTwo candidates={candidates} form={form} setForm={setForm} updateCandidate={updateCandidate} /> : null}
      {currentStep === 3 ? (
        <StepThree
          certificates={meta.certificates}
          schedules={visibleSchedules}
          selectedCertificate={selectedCertificate}
          selectedSchedule={selectedSchedule}
          setForm={setForm}
        />
      ) : null}
      {currentStep === 4 ? (
        <StepFour
          selectedCertificate={selectedCertificate}
          candidateCount={candidates.length}
          total={total}
          afterDiscount={afterDiscount}
          form={form}
          setForm={setForm}
        />
      ) : null}
      {currentStep === 5 ? (
        <StepFive
          form={form}
          candidates={candidates}
          selectedCertificate={selectedCertificate}
          selectedSchedule={selectedSchedule}
          afterDiscount={afterDiscount}
        />
      ) : null}

      <div className="registration-step-actions">
        <div className="registration-action-group">
          <button className="registration-button" type="button" onClick={() => navigate('/register')}>
            Hủy bỏ
          </button>
          {currentStep > 1 ? (
            <button className="registration-button" type="button" onClick={() => setCurrentStep((value) => value - 1)}>
              Quay lại
            </button>
          ) : null}
        </div>

        <div className="registration-action-group">
          <button className="registration-button" type="button">
            Lưu nháp
          </button>
          {currentStep < 5 ? (
            <button className="registration-button primary" type="button" onClick={handleNext}>
              Tiếp theo
              <AppIcon name="chevronRight" />
            </button>
          ) : (
            <>
              <button className="registration-button" type="button">
                Tạo và in phiếu
              </button>
              <button className="registration-button primary" type="button" onClick={handleCreate}>
                Tạo phiếu đăng ký
              </button>
            </>
          )}
        </div>
      </div>
    </ReceptionistRegistrationShell>
  );
}

function StepOne({ form, setForm }) {
  return (
    <SectionCard title="Bước 1 - Thông tin khách hàng" icon="user">
      <div className="registration-type-switch">
        <button
          className={`registration-type-option ${form.customerType === 'Khach tu do' ? 'active' : ''}`}
          type="button"
          onClick={() => setForm((current) => ({ ...current, customerType: 'Khach tu do' }))}
        >
          <div className="registration-type-option-copy">
            <strong>Khách tự do</strong>
            <span>Cá nhân tự đăng ký</span>
          </div>
          {form.customerType === 'Khach tu do' ? <AppIcon name="check" /> : null}
        </button>
        <button
          className={`registration-type-option ${form.customerType === 'Khach don vi' ? 'active' : ''}`}
          type="button"
          onClick={() => setForm((current) => ({ ...current, customerType: 'Khach don vi' }))}
        >
          <div className="registration-type-option-copy">
            <strong>Khách hàng đơn vị</strong>
            <span>Doanh nghiệp / tổ chức</span>
          </div>
          {form.customerType === 'Khach don vi' ? <AppIcon name="check" /> : null}
        </button>
      </div>

      <div className="registration-field-grid">
        <Field label="Họ và tên *" value={form.customerName} placeholder="Nguyễn Văn A" full onChange={(value) => setForm((current) => ({ ...current, customerName: value }))} />
        <Field label="Số điện thoại *" value={form.phone} placeholder="09xx-xxx-xxx" onChange={(value) => setForm((current) => ({ ...current, phone: value }))} />
        <Field label="Email" value={form.email} placeholder="email@example.com" onChange={(value) => setForm((current) => ({ ...current, email: value }))} />
        <Field
          label="Địa chỉ"
          value={form.address}
          placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
          full
          onChange={(value) => setForm((current) => ({ ...current, address: value }))}
        />
      </div>

      <label className="registration-inline-check">
        <input type="checkbox" checked={form.sameAsCandidate} onChange={(event) => setForm((current) => ({ ...current, sameAsCandidate: event.target.checked }))} />
        <span>
          <strong>Người đăng ký cũng là thí sinh</strong>
          <br />
          <small>Thông tin khách hàng sẽ được tự động điền vào danh sách thí sinh</small>
        </span>
      </label>
    </SectionCard>
  );
}

function StepTwo({ candidates, form, setForm, updateCandidate }) {
  return (
    <SectionCard title="Bước 2 - Danh sách thí sinh" icon="users">
      {!form.sameAsCandidate ? (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
          <button
            className="registration-button primary"
            type="button"
            onClick={() =>
              setForm((current) => ({
                ...current,
                candidates: [...current.candidates, { name: '', birthday: '', gender: 'Nam', phone: '', email: '' }],
              }))
            }
          >
            <AppIcon name="plusCircle" />
            <span>Thêm thí sinh</span>
          </button>
        </div>
      ) : null}

      <table className="registration-candidate-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Họ và tên *</th>
            <th>Ngày sinh</th>
            <th>Giới tính</th>
            <th>SĐT *</th>
            <th>Email</th>
          </tr>
        </thead>
        <tbody>
          {candidates.map((candidate, index) => (
            <tr key={`candidate-${index}`}>
              <td>{index + 1}</td>
              <td>
                <input value={candidate.name} onChange={(event) => updateCandidate(index, 'name', event.target.value)} />
              </td>
              <td>
                <input value={candidate.birthday} onChange={(event) => updateCandidate(index, 'birthday', event.target.value)} />
              </td>
              <td>
                <select value={candidate.gender} onChange={(event) => updateCandidate(index, 'gender', event.target.value)}>
                  <option>Nam</option>
                  <option>Nữ</option>
                </select>
              </td>
              <td>
                <input value={candidate.phone} onChange={(event) => updateCandidate(index, 'phone', event.target.value)} />
              </td>
              <td>
                <input value={candidate.email} onChange={(event) => updateCandidate(index, 'email', event.target.value)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {!form.sameAsCandidate ? <div className="registration-dashed-row">+ Thêm thí sinh</div> : null}
    </SectionCard>
  );
}

function StepThree({ certificates, schedules, selectedCertificate, selectedSchedule, setForm }) {
  return (
    <SectionCard title="Bước 3 - Chứng chỉ và lịch thi" icon="calendar">
      <div className="registration-field" style={{ marginBottom: 10 }}>
        <label>
          Loại chứng chỉ <span style={{ color: '#e25444' }}>*</span>
        </label>
      </div>
      <div className="registration-certificate-grid">
        {certificates.map((item) => (
          <button
            key={item.id}
            type="button"
            className="registration-certificate-option"
            style={selectedCertificate?.id === item.id ? { borderColor: '#6f8fd1', background: '#edf3ff' } : undefined}
            onClick={() => setForm((current) => ({ ...current, certificateId: item.id, scheduleId: '' }))}
          >
            <strong>{item.name}</strong>
            <span>{item.priceLabel} - {item.term}</span>
          </button>
        ))}
      </div>

      <div className="registration-field" style={{ marginBottom: 8 }}>
        <label>
          Chọn lịch thi <span style={{ color: '#e25444' }}>*</span>
        </label>
      </div>

      <table className="registration-schedule-table">
        <thead>
          <tr>
            <th />
            <th>Mã lịch</th>
            <th>Chứng chỉ</th>
            <th>Ngày thi</th>
            <th>Giờ</th>
            <th>Phòng</th>
            <th>Thời lượng</th>
            <th>Sức chứa</th>
            <th>Trạng thái</th>
          </tr>
        </thead>
        <tbody>
          {schedules.map((item) => (
            <tr key={item.id}>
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
                    style={selectedSchedule?.id === item.id ? { borderColor: '#446cbc', background: '#edf3ff' } : undefined}
                  />
                </button>
              </td>
              <td className="registration-code-link">{item.id}</td>
              <td>{item.certificateName}</td>
              <td>{item.date}</td>
              <td>{item.time}</td>
              <td>{item.room}</td>
              <td>{item.duration}</td>
              <td>{item.seats}</td>
              <td>
                <StatusBadge status={item.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </SectionCard>
  );
}

function StepFour({ selectedCertificate, candidateCount, afterDiscount, form, setForm }) {
  return (
    <SectionCard title="Bước 4 - Thông tin thanh toán" icon="money">
      <div className="registration-field-grid" style={{ marginBottom: 14 }}>
        <div className="registration-field">
          <label>Phương thức thanh toán *</label>
          <select className="registration-select" value={form.paymentMethod} onChange={(event) => setForm((current) => ({ ...current, paymentMethod: event.target.value }))}>
            <option value="Tien mat">Tiền mặt</option>
            <option value="Chuyen khoan">Chuyển khoản</option>
          </select>
        </div>
        <Field
          label="Chiết khấu (%)"
          value={String(form.discount)}
          onChange={(value) => setForm((current) => ({ ...current, discount: value }))}
          hint="Khách tự do: mặc định 0%. Chỉ áp dụng khi có chính sách đặc biệt."
        />
      </div>

      <div className="registration-table-card">
        <div className="registration-table-foot" style={{ borderBottom: '1px solid #edf1f7', paddingBottom: 12 }}>
          <strong>Tóm tắt chi phí</strong>
        </div>
        <div style={{ padding: '10px 14px' }}>
          <div className="registration-payment-row">
            <span>Loại chứng chỉ</span>
            <strong>{selectedCertificate?.name || 'Chưa chọn'}</strong>
          </div>
          <div className="registration-payment-row">
            <span>Đơn giá</span>
            <strong>{selectedCertificate?.priceLabel || '0 đ'}</strong>
          </div>
          <div className="registration-payment-row">
            <span>Số thí sinh</span>
            <strong>{candidateCount} người</strong>
          </div>
          <div className="registration-payment-row">
            <span>Chiết khấu</span>
            <strong>-{form.discount || 0}%</strong>
          </div>
          <div className="registration-payment-row">
            <span>Tổng sau chiết khấu</span>
            <strong style={{ color: '#446cbc' }}>{formatCurrency(afterDiscount)}</strong>
          </div>
        </div>
      </div>

      <div className="registration-field" style={{ marginTop: 14 }}>
        <label>Ghi chú thanh toán</label>
        <textarea
          className="registration-textarea"
          style={{ minHeight: 36, paddingTop: 9 }}
          value={form.note}
          onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
          placeholder="Ghi chú thêm về thanh toán..."
        />
      </div>
    </SectionCard>
  );
}

function StepFive({ form, candidates, selectedCertificate, selectedSchedule, afterDiscount }) {
  return (
    <SectionCard title="Bước 5 - Xác nhận thông tin" icon="checkCircle">
      <div className="registration-info-banner">
        Vui lòng kiểm tra lại thông tin trước khi tạo phiếu. Sau khi tạo, một số thông tin sẽ không thể chỉnh sửa.
      </div>

      <div className="registration-summary-panel">
        <article className="registration-confirm-card">
          <strong>Khách hàng</strong>
          <ConfirmRow label="Loại" value={form.customerType === 'Khach tu do' ? 'Khách tự do' : 'Khách đơn vị'} />
          <ConfirmRow label="Tên" value={form.customerName || 'Chưa nhập'} />
          <ConfirmRow label="SĐT" value={form.phone || 'Chưa nhập'} />
          <ConfirmRow label="Email" value={form.email || 'Chưa nhập'} />
        </article>

        <article className="registration-confirm-card">
          <strong>Chứng chỉ và lịch thi</strong>
          <ConfirmRow label="Loại CC" value={selectedCertificate?.name || 'Chưa chọn'} />
          <ConfirmRow label="Lịch thi" value={selectedSchedule ? `${selectedSchedule.date} ${selectedSchedule.time}` : 'Chưa chọn'} />
          <ConfirmRow label="Phòng" value={selectedSchedule?.room || 'Chưa chọn'} />
          <ConfirmRow label="Thí sinh" value={`${candidates.length} người`} />
        </article>
      </div>

      <div className="registration-total-strip">
        <span>Thanh toán</span>
        <span>
          Phương thức <strong>{form.paymentMethod === 'Tien mat' ? 'Tiền mặt' : 'Chuyển khoản'}</strong>
        </span>
        <span>
          Chiết khấu <strong>{form.discount || 0}%</strong>
        </span>
        <span>
          Tổng tiền <strong>{formatCurrency(afterDiscount)}</strong>
        </span>
      </div>
    </SectionCard>
  );
}

function Field({ hint, label, placeholder, value, full = false, onChange }) {
  return (
    <div className={`registration-field ${full ? 'full' : ''}`}>
      <label>{label}</label>
      <input className="registration-input" value={value} onChange={(event) => onChange?.(event.target.value)} placeholder={placeholder} />
      {hint ? <small>{hint}</small> : null}
    </div>
  );
}

function ConfirmRow({ label, value }) {
  return (
    <div className="registration-confirm-row">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

function formatCurrency(value) {
  return `${Number(value || 0).toLocaleString('vi-VN')} đ`;
}

export default RegistrationCreatePage;
