import React from 'react';

interface ContractorProjectFormProps {
  newProject: {
    client: string;
    name: string;
    address: string;
    date: string;
    agreed: number | '';
    notes: string;
  };
  setNewProject: (val: any) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const ContractorProjectForm: React.FC<ContractorProjectFormProps> = ({
  newProject,
  setNewProject,
  onSubmit,
}) => {
  return (
    <section className="p-5 sm:p-6 rounded-2xl bg-[#F8F2E9] text-zinc-900 shadow-xl border border-[#D8CBB8] space-y-4">
      <div className="flex items-center justify-between border-b-2 border-zinc-900 pb-2.5">
        <h2 className="text-sm sm:text-base font-black text-zinc-900 flex items-center gap-2">
          <span>➕ إنشاء مشروع / صفحة حساب جديدة لعملية مقاولات</span>
        </h2>
        <span className="text-xs text-stone-600">حفظ تلقائي ودائم على جهازك</span>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-700">اسم العميل *</label>
            <input
              type="text"
              required
              placeholder="مثال: أحمد محمد"
              value={newProject.client}
              onChange={(e) => setNewProject({ ...newProject, client: e.target.value })}
              className="w-full p-2.5 rounded-lg border-2 border-[#D8CBB8] focus:border-zinc-900 focus:outline-none text-xs sm:text-sm font-semibold text-zinc-900 bg-[#EADFD0]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-700">اسم المشروع / الشقة</label>
            <input
              type="text"
              placeholder="مثال: شقة 3 - فيلا الشيخ زايد"
              value={newProject.name}
              onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
              className="w-full p-2.5 rounded-lg border-2 border-[#D8CBB8] focus:border-zinc-900 focus:outline-none text-xs sm:text-sm font-semibold text-zinc-900 bg-[#EADFD0]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-700">العنوان / المكان</label>
            <input
              type="text"
              placeholder="مثال: المعادي - شارع 9"
              value={newProject.address}
              onChange={(e) => setNewProject({ ...newProject, address: e.target.value })}
              className="w-full p-2.5 rounded-lg border-2 border-[#D8CBB8] focus:border-zinc-900 focus:outline-none text-xs sm:text-sm font-semibold text-zinc-900 bg-[#EADFD0]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-700">تاريخ بدء المشروع</label>
            <input
              type="date"
              value={newProject.date}
              onChange={(e) => setNewProject({ ...newProject, date: e.target.value })}
              className="w-full p-2.5 rounded-lg border-2 border-[#D8CBB8] focus:border-zinc-900 focus:outline-none text-xs sm:text-sm font-semibold text-zinc-900 bg-[#EADFD0]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-700">المبلغ المتفق عليه الإجمالي (ج.م) *</label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              placeholder="0.00"
              value={newProject.agreed}
              onChange={(e) =>
                setNewProject({ ...newProject, agreed: e.target.value === '' ? '' : Number(e.target.value) })
              }
              className="w-full p-2.5 rounded-lg border-2 border-[#D8CBB8] focus:border-zinc-900 focus:outline-none text-xs sm:text-sm font-bold text-zinc-900 bg-[#EADFD0]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-700">ملاحظات الاتفاق</label>
            <input
              type="text"
              placeholder="أي تفاصيل أو شروط خاصة"
              value={newProject.notes}
              onChange={(e) => setNewProject({ ...newProject, notes: e.target.value })}
              className="w-full p-2.5 rounded-lg border-2 border-[#D8CBB8] focus:border-zinc-900 focus:outline-none text-xs sm:text-sm font-semibold text-zinc-900 bg-[#EADFD0]"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-black via-zinc-700 to-black hover:via-zinc-600 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
          >
            <span>💾 إنشاء صفحة حساب جديدة وإظهار الجداول</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setNewProject({
                client: '',
                name: '',
                address: '',
                date: new Date().toISOString().split('T')[0],
                agreed: '',
                notes: '',
              })
            }
            className="py-3 px-5 rounded-xl bg-[#DFD2BF] hover:bg-[#D8CBB8] text-zinc-800 font-bold text-xs sm:text-sm cursor-pointer"
          >
            مسح الحقول
          </button>
        </div>
      </form>
    </section>
  );
};
