import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  AppSettings,
  ClassRoom,
  DeletedRecordEntry,
  ExamPackage,
  ExamSession,
  ExamStatus,
  OptionLetter,
  Question,
  QuestionOption,
  QuestionType,
  SessionStatus,
  UserAccount,
  UserRole,
} from '../types/cbt';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const isSupabaseConfigured = (): boolean => {
  return (
    Boolean(rawUrl) &&
    Boolean(rawKey) &&
    rawUrl.startsWith('http') &&
    !rawUrl.includes('your-project-id.supabase.co') &&
    rawKey !== 'your-supabase-anon-key'
  );
};

export const supabase: SupabaseClient | null = isSupabaseConfigured()
  ? createClient(rawUrl, rawKey, {
      auth: {
        persistSession: false,
      },
    })
  : null;

export const getSupabaseProjectRef = (): string => {
  if (!isSupabaseConfigured()) return 'Belum Dikonfigurasi';
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname;
  } catch {
    return rawUrl;
  }
};

export function parseTimestampMs(ts?: string | null): number {
  if (!ts) return 0;
  const parsed = Date.parse(ts);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function isDeletedMoreRecently(
  params: {
    id?: string;
    table: DeletedRecordEntry['table'];
    identifier?: string;
    secondaryIdentifier?: string;
    name?: string;
    updatedAt?: string;
  },
  deletedRecords: DeletedRecordEntry[]
): boolean {
  if (!deletedRecords || deletedRecords.length === 0) return false;
  const cleanId = (params.id || '').trim().toLowerCase();
  const cleanIdent = (params.identifier || '').trim().toLowerCase();
  const cleanSec = (params.secondaryIdentifier || '').trim().toLowerCase();
  const cleanName = (params.name || '').trim().toLowerCase();
  const rowUpdatedMs = parseTimestampMs(params.updatedAt);

  for (const del of deletedRecords) {
    const sameTableOrUserGroup =
      del.table === params.table ||
      ((del.table === 'users' || del.table === 'students') &&
        (params.table === 'users' || params.table === 'students' || params.table === 'exam_sessions'));
    if (!sameTableOrUserGroup) continue;

    const delId = (del.id || '').trim().toLowerCase();
    const delIdent = (del.identifier || '').trim().toLowerCase();
    const delSec = (del.secondaryIdentifier || '').trim().toLowerCase();
    const delName = (del.name || '').trim().toLowerCase();

    const matched =
      (cleanId && delId && cleanId === delId) ||
      (cleanIdent && delIdent && cleanIdent === delIdent) ||
      (cleanSec && delSec && cleanSec === delSec) ||
      (cleanName && delName && cleanName === delName);

    if (matched) {
      const delMs = parseTimestampMs(del.deletedAt);
      // Toleransi 60 detik untuk perbedaan jam client vs server database
      if (rowUpdatedMs === 0 || delMs + 60000 >= rowUpdatedMs) {
        return true;
      }
    }
  }
  return false;
}

// ============================================================================
// ROW MAPPERS (PostgreSQL snake_case <-> TypeScript camelCase)
// ============================================================================

export function mapAppSettingsToRow(settings: AppSettings) {
  const nowIso = new Date().toISOString();
  return {
    id: settings.id || 'default',
    app_name: settings.appName,
    app_subtitle: settings.appSubtitle,
    school_name: settings.schoolName,
    npsn: settings.npsn,
    school_address: settings.schoolAddress,
    academic_year: settings.academicYear,
    semester: settings.semester,
    principal_name: settings.principalName,
    principal_nip: settings.principalNip,
    exam_card_title: settings.examCardTitle,
    student_no_prefix: settings.studentNoPrefix,
    default_kkm: Number(settings.defaultKkm ?? 75),
    city_signature: settings.citySignature,
    enable_alert_student_enter: Boolean(settings.enableAlertStudentEnter ?? true),
    enable_alert_student_completed: Boolean(settings.enableAlertStudentCompleted ?? true),
    enable_alert_student_tab_switch: Boolean(settings.enableAlertStudentTabSwitch ?? true),
    updated_at: settings.updatedAt || nowIso,
  };
}

export function mapRowToAppSettings(row: Record<string, unknown>): AppSettings {
  return {
    id: String(row.id ?? 'default'),
    appName: String(row.app_name ?? 'NusantaraCBT'),
    appSubtitle: String(
      row.app_subtitle ?? 'Sistem Evaluasi & Ujian Berbasis Komputer Nasional'
    ),
    schoolName: String(row.school_name ?? 'SMA Negeri 1 Nusantara Jakarta'),
    npsn: String(row.npsn ?? '20100101'),
    schoolAddress: String(
      row.school_address ?? 'Jl. Pendidikan Nasional No. 10, Menteng, Jakarta Pusat'
    ),
    academicYear: String(row.academic_year ?? '2026/2027'),
    semester: (row.semester as 'Ganjil' | 'Genap') || 'Genap',
    principalName: String(row.principal_name ?? 'Dr. H. Surya Dharma, M.Pd.'),
    principalNip: String(row.principal_nip ?? '19720514 199802 1 001'),
    examCardTitle: String(
      row.exam_card_title ?? 'KARTU PESERTA PENILAIAN AKHIR TAHUN (CBT)'
    ),
    studentNoPrefix: String(row.student_no_prefix ?? '26-01-0104-'),
    defaultKkm: Number(row.default_kkm ?? 75),
    citySignature: String(row.city_signature ?? 'Jakarta'),
    enableAlertStudentEnter: row.enable_alert_student_enter !== undefined ? Boolean(row.enable_alert_student_enter) : true,
    enableAlertStudentCompleted: row.enable_alert_student_completed !== undefined ? Boolean(row.enable_alert_student_completed) : true,
    enableAlertStudentTabSwitch: row.enable_alert_student_tab_switch !== undefined ? Boolean(row.enable_alert_student_tab_switch) : true,
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export function mapClassToRow(cls: ClassRoom) {
  const nowIso = new Date().toISOString();
  return {
    id: cls.id,
    kode_kelas: cls.kodeKelas,
    nama_kelas: cls.namaKelas,
    tingkat: cls.tingkat,
    jurusan: cls.jurusan,
    wali_kelas: cls.waliKelas,
    ruang_ujian: cls.ruangUjian,
    kapasitas: Number(cls.kapasitas),
    tahun_ajaran: cls.tahunAjaran,
    updated_at: cls.updatedAt || nowIso,
  };
}

export function mapRowToClass(row: Record<string, unknown>): ClassRoom {
  return {
    id: String(row.id),
    kodeKelas: String(row.kode_kelas ?? ''),
    namaKelas: String(row.nama_kelas ?? ''),
    tingkat: (row.tingkat as ClassRoom['tingkat']) || 'XII',
    jurusan: (row.jurusan as ClassRoom['jurusan']) || 'MIPA',
    waliKelas: String(row.wali_kelas ?? ''),
    ruangUjian: String(row.ruang_ujian ?? ''),
    kapasitas: Number(row.kapasitas ?? 36),
    tahunAjaran: String(row.tahun_ajaran ?? '2026/2027'),
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export function mapUserToRow(user: UserAccount): Record<string, unknown> {
  const nowIso = new Date().toISOString();
  const row: Record<string, unknown> = {
    id: user.id,
    username: user.username,
    password: user.password || 'CBT-2026*',
    name: user.name,
    role: user.role === 'siswa' ? 'proktor' : user.role,
    kelas: user.kelas,
    nomor_peserta: user.nomorPeserta,
    jenis_kelamin: user.jenisKelamin,
    sekolah: user.sekolah,
    updated_at: user.updatedAt || nowIso,
  };
  if (user.authUserId) {
    row.auth_user_id = user.authUserId;
  }
  return row;
}

export function mapUserToRowLegacy(user: UserAccount): Record<string, unknown> {
  const nowIso = new Date().toISOString();
  const row: Record<string, unknown> = {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role === 'siswa' ? 'proktor' : user.role,
    kelas: user.kelas,
    nomor_peserta: user.nomorPeserta,
    jenis_kelamin: user.jenisKelamin,
    sekolah: user.sekolah,
    updated_at: user.updatedAt || nowIso,
  };
  if (user.authUserId) {
    row.auth_user_id = user.authUserId;
  }
  return row;
}

export function mapStudentToRow(student: UserAccount): Record<string, unknown> {
  const nowIso = new Date().toISOString();
  const row: Record<string, unknown> = {
    id: student.id,
    username: student.username,
    password: student.password || 'CBT-2026',
    name: student.name,
    role: 'siswa',
    kelas: student.kelas,
    nomor_peserta: student.nomorPeserta,
    jenis_kelamin: student.jenisKelamin,
    sekolah: student.sekolah,
    updated_at: student.updatedAt || nowIso,
  };
  if (student.authUserId) {
    row.auth_user_id = student.authUserId;
  }
  return row;
}

export function mapRowToUser(row: Record<string, unknown>): UserAccount {
  const role = (row.role as UserRole) || 'siswa';
  return {
    id: String(row.id),
    authUserId: row.auth_user_id ? String(row.auth_user_id) : undefined,
    username: String(row.username ?? ''),
    password: row.password ? String(row.password) : 'CBT-2026*',
    name: String(row.name ?? ''),
    role,
    kelas: String(row.kelas ?? ''),
    nomorPeserta: String(row.nomor_peserta ?? ''),
    jenisKelamin: (row.jenis_kelamin as 'L' | 'P') || 'L',
    sekolah: String(row.sekolah ?? 'SMA Negeri 1 Nusantara Jakarta'),
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export function mapExamToRow(exam: ExamPackage) {
  const nowIso = new Date().toISOString();
  return {
    id: exam.id,
    code: exam.code,
    title: exam.title,
    subject: exam.subject,
    kelas_target: exam.kelasTarget,
    exam_date: exam.examDate ?? null,
    start_time: exam.startTime ?? null,
    end_time: exam.endTime ?? null,
    duration_minutes: Number(exam.durationMinutes),
    token: exam.token,
    status: exam.status,
    passing_score: Number(exam.passingScore),
    show_explanation_after_submit: Boolean(exam.showExplanationAfterSubmit),
    min_half_duration_submit: Boolean(exam.minHalfDurationSubmitRequired),
    allow_multiple_attempts: Boolean(exam.allowMultipleAttempts),
    max_attempts: typeof exam.maxAttempts === 'number' ? Math.max(0, Math.floor(exam.maxAttempts)) : 0,
    instructions: exam.instructions,
    source_exam_id: exam.sourceExamId ?? null,
    bank_soal_name: exam.bankSoalName ?? null,
    created_at: exam.createdAt,
    updated_at: exam.updatedAt || exam.createdAt || nowIso,
  };
}

export function mapExamToRowLegacy(exam: ExamPackage) {
  const nowIso = new Date().toISOString();
  return {
    id: exam.id,
    code: exam.code,
    title: exam.title,
    subject: exam.subject,
    kelas_target: exam.kelasTarget,
    duration_minutes: Number(exam.durationMinutes),
    token: exam.token,
    status: exam.status,
    passing_score: Number(exam.passingScore),
    show_explanation_after_submit: Boolean(exam.showExplanationAfterSubmit),
    instructions: exam.instructions,
    created_at: exam.createdAt,
    updated_at: exam.updatedAt || exam.createdAt || nowIso,
  };
}

export function mapRowToExam(row: Record<string, unknown>): ExamPackage {
  return {
    id: String(row.id),
    code: String(row.code ?? ''),
    title: String(row.title ?? ''),
    subject: String(row.subject ?? ''),
    kelasTarget: String(row.kelas_target ?? 'Semua Kelas XII'),
    examDate: row.exam_date ? String(row.exam_date) : undefined,
    startTime: row.start_time ? String(row.start_time) : undefined,
    endTime: row.end_time ? String(row.end_time) : undefined,
    durationMinutes: Number(row.duration_minutes ?? 45),
    token: String(row.token ?? ''),
    status: (row.status as ExamStatus) || 'active',
    passingScore: Number(row.passing_score ?? 75),
    showExplanationAfterSubmit: Boolean(row.show_explanation_after_submit ?? true),
    minHalfDurationSubmitRequired: Boolean(row.min_half_duration_submit ?? false),
    allowMultipleAttempts: Boolean(row.allow_multiple_attempts ?? false),
    maxAttempts:
      row.max_attempts !== undefined && row.max_attempts !== null
        ? Number(row.max_attempts)
        : 0,
    instructions: Array.isArray(row.instructions)
      ? (row.instructions as string[])
      : [],
    sourceExamId: row.source_exam_id ? String(row.source_exam_id) : undefined,
    bankSoalName: row.bank_soal_name ? String(row.bank_soal_name) : undefined,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: row.updated_at ? String(row.updated_at) : String(row.created_at ?? new Date().toISOString()),
  };
}

export function sanitizeStorageSegment(input: string, fallback = 'umum'): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || fallback;
}

export function buildExamBankSoalFolder(params: {
  examCode: string;
  examTitle?: string;
  bankSoalName?: string;
  userId?: string;
}): string {
  const paketSegment = sanitizeStorageSegment(
    params.examCode || params.examTitle || 'paket-ujian',
    'paket-ujian'
  );
  const bankSegment = sanitizeStorageSegment(
    params.bankSoalName || 'bank-soal-umum',
    'bank-soal-umum'
  );
  const paketFolder = paketSegment.startsWith('paket-')
    ? paketSegment
    : `paket-${paketSegment}`;
  const bankFolder = bankSegment.startsWith('bank-soal-')
    ? bankSegment
    : `bank-soal-${bankSegment}`;

  if (params.userId && params.userId.trim()) {
    return `${params.userId.trim()}/${paketFolder}/${bankFolder}`;
  }
  return `${paketFolder}/${bankFolder}`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });
}

export function mapQuestionToRow(q: Question) {
  const nowIso = new Date().toISOString();
  return {
    id: q.id,
    exam_id: q.examId || null,
    number: Number(q.number),
    question_type: q.questionType || 'pilihan_ganda',
    topic: q.topic,
    stimulus: q.stimulus ?? null,
    question_text: q.questionText,
    image_url: q.imageUrl ?? null,
    storage_path: q.storagePath ?? null,
    options: q.options,
    correct_option: q.correctOption || 'A',
    essay_answer_key: q.essayAnswerKey ?? null,
    points: Number(q.points),
    explanation: q.explanation,
    updated_at: q.updatedAt || nowIso,
  };
}

export function mapQuestionToRowLegacy(q: Question) {
  const nowIso = new Date().toISOString();
  return {
    id: q.id,
    exam_id: q.examId,
    number: Number(q.number),
    topic: q.topic,
    stimulus: q.stimulus ?? null,
    question_text: q.questionText,
    image_url: q.imageUrl ?? null,
    storage_path: q.storagePath ?? null,
    options: q.options,
    correct_option: q.correctOption || 'A',
    points: Number(q.points),
    explanation: q.explanation,
    updated_at: q.updatedAt || nowIso,
  };
}

export function mapRowToQuestion(row: Record<string, unknown>): Question {
  const rawType = String(row.question_type ?? 'pilihan_ganda');
  const questionType: QuestionType =
    rawType === 'esai' ? 'esai' : 'pilihan_ganda';
  return {
    id: String(row.id),
    examId: String(row.exam_id ?? ''),
    number: Number(row.number ?? 1),
    questionType,
    topic: String(row.topic ?? ''),
    stimulus: row.stimulus ? String(row.stimulus) : undefined,
    questionText: String(row.question_text ?? ''),
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    storagePath: row.storage_path ? String(row.storage_path) : undefined,
    options: Array.isArray(row.options)
      ? (row.options as QuestionOption[])
      : [],
    correctOption: (row.correct_option as OptionLetter) || 'A',
    essayAnswerKey: row.essay_answer_key
      ? String(row.essay_answer_key)
      : undefined,
    points: Number(row.points ?? 10),
    explanation: String(row.explanation ?? ''),
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export function mapSessionToRow(s: ExamSession) {
  const nowIso = new Date().toISOString();
  return {
    id: s.id,
    exam_id: s.examId,
    student_id: s.studentId,
    student_name: s.studentName,
    student_username: s.studentUsername,
    student_kelas: s.studentKelas,
    student_nomor_peserta: s.studentNomorPeserta,
    started_at: s.startedAt,
    submitted_at: s.submittedAt ?? null,
    status: s.status,
    answers: s.answers,
    doubt_flags: s.doubtFlags,
    remaining_seconds: Number(s.remainingSeconds),
    tab_switch_count: Number(s.tabSwitchCount),
    score: Number(s.score),
    earned_points: Number(s.earnedPoints),
    max_points: Number(s.maxPoints),
    correct_count: Number(s.correctCount),
    wrong_count: Number(s.wrongCount),
    unanswered_count: Number(s.unansweredCount),
    total_questions: Number(s.totalQuestions),
    updated_at: s.updatedAt || s.submittedAt || s.startedAt || nowIso,
  };
}

export function mapRowToSession(row: Record<string, unknown>): ExamSession {
  return {
    id: String(row.id ?? row.session_id ?? ''),
    examId: String(row.exam_id ?? ''),
    studentId: String(row.student_id ?? ''),
    studentName: String(row.student_name ?? row.nama_siswa ?? ''),
    studentUsername: String(row.student_username ?? row.nisn ?? ''),
    studentKelas: String(row.student_kelas ?? row.nama_kelas ?? ''),
    studentNomorPeserta: String(
      row.student_nomor_peserta ?? row.nomor_peserta ?? ''
    ),
    startedAt: String(
      row.started_at ?? row.waktu_mulai ?? new Date().toISOString()
    ),
    submittedAt:
      row.submitted_at || row.waktu_selesai
        ? String(row.submitted_at ?? row.waktu_selesai)
        : undefined,
    status:
      ((row.status ?? row.status_sesi) as SessionStatus) || 'in_progress',
    answers:
      row.answers && typeof row.answers === 'object'
        ? (row.answers as Record<string, string>)
        : row.jawaban_siswa && typeof row.jawaban_siswa === 'object'
        ? (row.jawaban_siswa as Record<string, string>)
        : {},
    doubtFlags:
      row.doubt_flags && typeof row.doubt_flags === 'object'
        ? (row.doubt_flags as Record<string, boolean>)
        : {},
    remainingSeconds: Number(row.remaining_seconds ?? 0),
    tabSwitchCount: Number(row.tab_switch_count ?? row.pelanggaran_tab ?? 0),
    score: Number(row.score ?? row.nilai_akhir ?? 0),
    earnedPoints: Number(
      row.earned_points ?? row.poin_diperoleh ?? row.score ?? row.nilai_akhir ?? 0
    ),
    maxPoints: Number(row.max_points ?? row.poin_maksimal ?? 100),
    correctCount: Number(row.correct_count ?? row.jumlah_benar ?? 0),
    wrongCount: Number(row.wrong_count ?? row.jumlah_salah ?? 0),
    unansweredCount: Number(row.unanswered_count ?? row.jumlah_kosong ?? 0),
    totalQuestions: Number(row.total_questions ?? row.total_soal ?? 0),
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at
      ? String(row.updated_at)
      : row.submitted_at || row.waktu_selesai
      ? String(row.submitted_at ?? row.waktu_selesai)
      : row.started_at || row.waktu_mulai
      ? String(row.started_at ?? row.waktu_mulai)
      : undefined,
  };
}

export function findMatchingStudentForSession(
  s: Pick<
    ExamSession,
    | 'studentId'
    | 'studentUsername'
    | 'studentNomorPeserta'
    | 'studentName'
    | 'studentKelas'
  >,
  usersList: UserAccount[]
): UserAccount | undefined {
  const stuList = usersList.filter((u) => u.role === 'siswa');
  if (stuList.length === 0) return undefined;

  // 1. Exact ID match in students
  const byId = stuList.find((st) => st.id === s.studentId);
  if (byId) return byId;

  // 2. Match by NISN / username
  const cleanUser = (s.studentUsername || '').trim().toLowerCase();
  if (cleanUser) {
    const byUsername = stuList.find(
      (st) => st.username.trim().toLowerCase() === cleanUser
    );
    if (byUsername) return byUsername;
  }

  // 3. Match by Nomor Peserta
  const cleanNo = (s.studentNomorPeserta || '').trim().toLowerCase();
  if (cleanNo) {
    const byNoPeserta = stuList.find(
      (st) => st.nomorPeserta.trim().toLowerCase() === cleanNo
    );
    if (byNoPeserta) return byNoPeserta;
  }

  // 4. Match by Name + Kelas
  const cleanName = (s.studentName || '').trim().toLowerCase();
  const cleanKelas = (s.studentKelas || '').trim().toLowerCase();
  if (cleanName) {
    const byName = stuList.find(
      (st) =>
        st.name.trim().toLowerCase() === cleanName &&
        (!cleanKelas || st.kelas.trim().toLowerCase() === cleanKelas)
    );
    if (byName) return byName;
  }

  return undefined;
}

export function integrateSessionWithStudents(
  session: ExamSession,
  usersList: UserAccount[]
): { session: ExamSession; matchedStudent?: UserAccount } {
  const matched = findMatchingStudentForSession(session, usersList);
  if (!matched) {
    return { session };
  }
  return {
    matchedStudent: matched,
    session: {
      ...session,
      studentId: matched.id,
      studentName: matched.name || session.studentName,
      studentUsername: matched.username || session.studentUsername,
      studentKelas: matched.kelas || session.studentKelas,
      studentNomorPeserta:
        matched.nomorPeserta || session.studentNomorPeserta,
    },
  };
}

// ============================================================================
// SUPABASE CRUD & SYNC SERVICE
// ============================================================================

async function resilientUpsert(
  client: SupabaseClient,
  tableName: string,
  rows: Record<string, unknown>[],
  onConflict = 'id'
): Promise<{ ok: boolean; error?: string }> {
  if (rows.length === 0) return { ok: true };

  // Attempt 1: full rows
  const { error: err1 } = await client.from(tableName).upsert(rows, { onConflict });
  if (!err1) return { ok: true };

  let currentRows = [...rows];
  let lastErr = err1;

  // Attempt 2: strip 'auth_user_id' if schema cache doesn't know it
  if (
    lastErr.message.toLowerCase().includes('auth_user_id') ||
    lastErr.message.toLowerCase().includes('schema cache')
  ) {
    currentRows = currentRows.map((r) => {
      const copy = { ...r };
      delete copy.auth_user_id;
      return copy;
    });
    const { error: err2 } = await client.from(tableName).upsert(currentRows, { onConflict });
    if (!err2) return { ok: true };
    lastErr = err2;
  }

  // Attempt 3: strip 'password' if not yet migrated on that table
  if (lastErr.message.toLowerCase().includes('password')) {
    currentRows = currentRows.map((r) => {
      const copy = { ...r };
      delete copy.password;
      return copy;
    });
    const { error: err3 } = await client.from(tableName).upsert(currentRows, { onConflict });
    if (!err3) return { ok: true };
    lastErr = err3;
  }

  // Attempt 4: strip newly added exam columns if missing in legacy table
  if (
    lastErr.message.toLowerCase().includes('source_exam_id') ||
    lastErr.message.toLowerCase().includes('bank_soal_name')
  ) {
    currentRows = currentRows.map((r) => {
      const copy = { ...r };
      delete copy.source_exam_id;
      delete copy.bank_soal_name;
      return copy;
    });
    const { error: err4a } = await client.from(tableName).upsert(currentRows, { onConflict });
    if (!err4a) return { ok: true };
    lastErr = err4a;
  }

  if (
    lastErr.message.toLowerCase().includes('exam_date') ||
    lastErr.message.toLowerCase().includes('start_time') ||
    lastErr.message.toLowerCase().includes('end_time') ||
    lastErr.message.toLowerCase().includes('source_exam_id') ||
    lastErr.message.toLowerCase().includes('bank_soal_name') ||
    lastErr.message.toLowerCase().includes('min_half_duration_submit') ||
    lastErr.message.toLowerCase().includes('allow_multiple_attempts') ||
    lastErr.message.toLowerCase().includes('max_attempts')
  ) {
    currentRows = currentRows.map((r) => {
      const copy = { ...r };
      delete copy.exam_date;
      delete copy.start_time;
      delete copy.end_time;
      delete copy.source_exam_id;
      delete copy.bank_soal_name;
      delete copy.min_half_duration_submit;
      delete copy.allow_multiple_attempts;
      delete copy.max_attempts;
      return copy;
    });
    const { error: err4 } = await client.from(tableName).upsert(currentRows, { onConflict });
    if (!err4) return { ok: true };
    lastErr = err4;
  }

  // Attempt 5: strip newly added question columns if missing in legacy table
  if (
    lastErr.message.toLowerCase().includes('question_type') ||
    lastErr.message.toLowerCase().includes('essay_answer_key')
  ) {
    currentRows = currentRows.map((r) => {
      const copy = { ...r };
      delete copy.question_type;
      delete copy.essay_answer_key;
      return copy;
    });
    const { error: err5 } = await client.from(tableName).upsert(currentRows, { onConflict });
    if (!err5) return { ok: true };
    lastErr = err5;
  }

  return { ok: false, error: lastErr.message };
}

export type SupabaseConnectionState =
  | 'unconfigured'
  | 'checking'
  | 'connected'
  | 'schema_missing'
  | 'paused'
  | 'error';

export type SupabaseErrorCategory =
  | 'unconfigured'
  | 'network_offline'
  | 'timeout'
  | 'project_paused'
  | 'auth_error'
  | 'schema_missing'
  | 'server_error'
  | 'unknown';

export interface SupabaseDetailedCheckResult {
  state: SupabaseConnectionState;
  displayStatus:
    | 'Terhubung'
    | 'Gagal Terhubung'
    | 'Menghubungkan...'
    | 'Belum Dikonfigurasi'
    | 'Proyek Dijeda'
    | 'Tabel Belum Dibuat';
  message: string;
  latencyMs: number;
  checkedAt: string;
  errorCategory?: SupabaseErrorCategory;
  errorDetails?: string;
  suggestedAction?: string;
  isPaused?: boolean;
  httpStatus?: number;
  tableNameUsed?: string;
}

export interface TableHealthStatus {
  tableName: string;
  shortName: string;
  menuLabel: string;
  exists: boolean;
  rowCount: number;
  hasPasswordColumn?: boolean;
  errorMessage?: string;
}

export interface TableHealthCheckResult {
  ok: boolean;
  allReady: boolean;
  missingTables: string[];
  tables: TableHealthStatus[];
}

export const supabaseService = {
  async checkAllTablesHealth(): Promise<TableHealthCheckResult> {
    const tableDefs = [
      {
        tableName: 'public.app_settings',
        shortName: 'app_settings',
        menuLabel: 'Pengaturan Aplikasi & Sekolah',
        checkPassword: false,
      },
      {
        tableName: 'public.classes',
        shortName: 'classes',
        menuLabel: 'Master Data Kelas',
        checkPassword: false,
      },
      {
        tableName: 'public.students',
        shortName: 'students',
        menuLabel: 'Data Siswa (+ Password)',
        checkPassword: true,
      },
      {
        tableName: 'public.users',
        shortName: 'users',
        menuLabel: 'Manajemen User (+ Password)',
        checkPassword: true,
      },
      {
        tableName: 'public.exams',
        shortName: 'exams',
        menuLabel: 'Paket & Jadwal Ujian',
        checkPassword: false,
      },
      {
        tableName: 'public.questions',
        shortName: 'questions',
        menuLabel: 'Bank Soal & Kunci',
        checkPassword: false,
      },
      {
        tableName: 'public.exam_sessions',
        shortName: 'exam_sessions',
        menuLabel: 'Data Nilai & Sesi Ujian (Terhubung students)',
        checkPassword: false,
      },
      {
        tableName: 'public.v_rekap_nilai',
        shortName: 'v_rekap_nilai',
        menuLabel: 'View Rekap Nilai (Integrasi students & exam_sessions)',
        checkPassword: false,
      },
    ];

    if (!supabase) {
      return {
        ok: false,
        allReady: false,
        missingTables: tableDefs.map((t) => t.tableName),
        tables: tableDefs.map((t) => ({
          tableName: t.tableName,
          shortName: t.shortName,
          menuLabel: t.menuLabel,
          exists: false,
          rowCount: 0,
          errorMessage: 'Koneksi Supabase belum dikonfigurasi',
        })),
      };
    }

    const client = supabase;
    const results: TableHealthStatus[] = await Promise.all(
      tableDefs.map(async (t) => {
        try {
          const { count, error } = await client
            .from(t.shortName)
            .select('*', { count: 'exact', head: true });

          if (error) {
            return {
              tableName: t.tableName,
              shortName: t.shortName,
              menuLabel: t.menuLabel,
              exists: false,
              rowCount: 0,
              errorMessage: error.message,
            };
          }

          let hasPasswordColumn: boolean | undefined = undefined;
          if (t.checkPassword) {
            const { error: passErr } = await client
              .from(t.shortName)
              .select('password')
              .limit(1);
            hasPasswordColumn = !passErr;
          }

          return {
            tableName: t.tableName,
            shortName: t.shortName,
            menuLabel: t.menuLabel,
            exists: true,
            rowCount: count ?? 0,
            hasPasswordColumn,
          };
        } catch (err) {
          return {
            tableName: t.tableName,
            shortName: t.shortName,
            menuLabel: t.menuLabel,
            exists: false,
            rowCount: 0,
            errorMessage: err instanceof Error ? err.message : 'Error',
          };
        }
      })
    );

    const missingTables = results
      .filter((r) => !r.exists || r.hasPasswordColumn === false)
      .map((r) =>
        !r.exists ? r.tableName : `${r.tableName} (kolom password belum ada)`
      );

    return {
      ok: true,
      allReady: missingTables.length === 0,
      missingTables,
      tables: results,
    };
  },

  async autoCreateTablesInDatabase(
    payload?: {
      appSettings?: AppSettings;
      classes: ClassRoom[];
      users: UserAccount[];
      exams: ExamPackage[];
      questions: Question[];
      sessions: ExamSession[];
    },
    deletedRecords: DeletedRecordEntry[] = []
  ): Promise<{
    ok: boolean;
    rpcExecuted: boolean;
    message: string;
    health: TableHealthCheckResult;
  }> {
    if (!supabase) {
      const emptyHealth = await this.checkAllTablesHealth();
      return {
        ok: false,
        rpcExecuted: false,
        message: 'Koneksi Supabase belum dikonfigurasi.',
        health: emptyHealth,
      };
    }

    // 1. Check current tables first
    let health = await this.checkAllTablesHealth();
    let rpcExecuted = false;

    // 2. If any table or column is missing, try automatic DDL creation via RPC
    if (!health.allReady) {
      const rpcCandidates = [
        { fn: 'exec_sql', arg: { sql_query: SUPABASE_SCHEMA_SQL } },
        { fn: 'exec_sql', arg: { sql: SUPABASE_SCHEMA_SQL } },
        { fn: 'exec_sql', arg: { query: SUPABASE_SCHEMA_SQL } },
        { fn: 'run_sql', arg: { sql: SUPABASE_SCHEMA_SQL } },
        { fn: 'execute_sql', arg: { sql_query: SUPABASE_SCHEMA_SQL } },
      ];

      for (const candidate of rpcCandidates) {
        try {
          const { error } = await supabase.rpc(candidate.fn, candidate.arg);
          if (!error) {
            rpcExecuted = true;
            break;
          }
        } catch {
          // Ignore and try next RPC signature
        }
      }

      // Re-check health after RPC attempt
      health = await this.checkAllTablesHealth();
    }

    // 3. Sync data to all existing tables automatically
    if (payload) {
      await this.syncAllToSupabase(payload, deletedRecords);
      health = await this.checkAllTablesHealth();
    }

    if (health.allReady) {
      return {
        ok: true,
        rpcExecuted,
        message: rpcExecuted
          ? 'Seluruh 7 tabel & kolom password berhasil dibuat otomatis via RPC dan disinkronkan!'
          : 'Pemeriksaan selesai: Seluruh 7 tabel database beserta kolom password sudah lengkap dan tersinkronisasi.',
        health,
      };
    }

    return {
      ok: false,
      rpcExecuted,
      message: `Ditemukan ${health.missingTables.length} tabel/kolom yang belum tersedia di Supabase (${health.missingTables.join(
        ', '
      )}). Salin & jalankan Skrip SQL Otomatis di bawah satu kali pada Supabase SQL Editor untuk mengaktifkan fungsi auto-migration.`,
      health,
    };
  },

  /**
   * Melakukan pemeriksaan koneksi nyata ke database PostgreSQL Supabase.
   * Mengukur latensi (ms), memvalidasi status kueri riil, dan mendeteksi:
   * - Proyek dijeda (paused)
   * - Gangguan jaringan / offline
   * - Timeout
   * - Kesalahan otentikasi / izin RLS
   * - Tabel belum dibuat
   */
  async checkConnectionDetailed(options?: {
    timeoutMs?: number;
    customTable?: string;
  }): Promise<SupabaseDetailedCheckResult> {
    const nowIso = new Date().toISOString();

    // 1. Cek koneksi fisik browser / internet
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return {
        state: 'error',
        displayStatus: 'Gagal Terhubung',
        message: 'Perangkat sedang luring (offline). Tidak ada koneksi internet terdeteksi.',
        latencyMs: 0,
        checkedAt: nowIso,
        errorCategory: 'network_offline',
        errorDetails: 'navigator.onLine bernilai false (koneksi jaringan terputus).',
        suggestedAction:
          'Pastikan perangkat terhubung ke jaringan internet (Wi-Fi atau data seluler) lalu klik "Coba Lagi".',
      };
    }

    // 2. Cek apakah URL dan API key sudah terkonfigurasi
    if (!isSupabaseConfigured() || !supabase) {
      return {
        state: 'unconfigured',
        displayStatus: 'Belum Dikonfigurasi',
        message:
          'Variabel environment VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY belum diatur dengan benar.',
        latencyMs: 0,
        checkedAt: nowIso,
        errorCategory: 'unconfigured',
        errorDetails: 'URL atau Anon Key masih berupa placeholder default atau kosong.',
        suggestedAction:
          'Buka file .env dan isi VITE_SUPABASE_URL serta VITE_SUPABASE_ANON_KEY dengan kredensial proyek Supabase Anda.',
      };
    }

    const timeoutMs = options?.timeoutMs ?? 8000;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const start = performance.now();
    const targetTable = options?.customTable || 'app_settings';

    try {
      // 3. Eksekusi query database nyata (read-only, non-sensitif, 1 baris)
      let queryRes = await supabase
        .from(targetTable)
        .select('id')
        .limit(1)
        .abortSignal(controller.signal);

      // Jika tabel app_settings belum siap, fallback ke classes untuk verifikasi koneksi PostgreSQL
      if (
        queryRes.error &&
        (queryRes.error.code === '42P01' ||
          queryRes.error.message?.toLowerCase().includes('does not exist'))
      ) {
        const fallbackRes = await supabase
          .from('classes')
          .select('id')
          .limit(1)
          .abortSignal(controller.signal);
        if (!fallbackRes.error) {
          queryRes = fallbackRes;
        }
      }

      clearTimeout(timer);
      const latencyMs = Math.max(1, Math.round(performance.now() - start));
      const resCheckedAt = new Date().toISOString();

      const errMsg = (queryRes.error?.message || '').toLowerCase();
      const errDetails = (queryRes.error?.details || '').toLowerCase();
      const httpStatus = queryRes.status;

      // 4. Deteksi apakah project Supabase berstatus Dijeda (Paused)
      const isPaused =
        httpStatus === 503 ||
        httpStatus === 521 ||
        httpStatus === 520 ||
        errMsg.includes('paused') ||
        errMsg.includes('inactive') ||
        errMsg.includes('cloudflare') ||
        errDetails.includes('paused') ||
        errDetails.includes('inactive');

      if (isPaused) {
        return {
          state: 'paused',
          displayStatus: 'Proyek Dijeda',
          message:
            'Proyek Supabase berstatus dijeda (paused) oleh penyedia layanan karena tidak ada aktivitas.',
          latencyMs,
          checkedAt: resCheckedAt,
          errorCategory: 'project_paused',
          errorDetails: `Server mengembalikan HTTP ${httpStatus || 503}: Proyek dalam status paused/dijeda.`,
          suggestedAction:
            'Buka Supabase Dashboard resmi (https://supabase.com/dashboard) dan klik "Restore / Resume Project". Frontend aplikasi tidak dapat mengaktifkan proyek yang dijeda secara langsung tanpa izin administratif.',
          isPaused: true,
          httpStatus,
          tableNameUsed: targetTable,
        };
      }

      // 5. Deteksi kesalahan autentikasi / izin RLS
      const isAuthError =
        httpStatus === 401 ||
        httpStatus === 403 ||
        queryRes.error?.code === 'PGRST301' ||
        errMsg.includes('jwt') ||
        errMsg.includes('apikey') ||
        errMsg.includes('permission denied') ||
        errMsg.includes('unauthorized');

      if (isAuthError) {
        return {
          state: 'error',
          displayStatus: 'Gagal Terhubung',
          message:
            'Autentikasi Supabase ditolak. Kredensial anon key tidak valid atau izin akses dibatasi.',
          latencyMs,
          checkedAt: resCheckedAt,
          errorCategory: 'auth_error',
          errorDetails: queryRes.error?.message || `HTTP ${httpStatus}: Akses ditolak.`,
          suggestedAction:
            'Periksa nilai VITE_SUPABASE_ANON_KEY di file .env dan pastikan anon public key sesuai dengan Project Settings > API di Dashboard Supabase.',
          httpStatus,
          tableNameUsed: targetTable,
        };
      }

      // 6. Deteksi tabel belum dibuat (Schema Missing)
      const isMissingTable =
        queryRes.error &&
        (queryRes.error.code === '42P01' ||
          errMsg.includes('does not exist') ||
          errMsg.includes('schema cache'));

      if (isMissingTable) {
        return {
          state: 'schema_missing',
          displayStatus: 'Tabel Belum Dibuat',
          message:
            'Koneksi ke PostgreSQL Supabase berhasil, namun tabel database aplikasi belum dibuat.',
          latencyMs,
          checkedAt: resCheckedAt,
          errorCategory: 'schema_missing',
          errorDetails: queryRes.error?.message,
          suggestedAction:
            'Buka tab Database Supabase di menu Sistem dan klik "Buat & Perbaiki Tabel Otomatis" atau jalankan skrip migrasi SQL di Supabase SQL Editor.',
          tableNameUsed: targetTable,
        };
      }

      // 7. Kesalahan umum lainnya dari database
      if (queryRes.error) {
        return {
          state: 'error',
          displayStatus: 'Gagal Terhubung',
          message: `Database Supabase mengembalikan galat: ${queryRes.error.message}`,
          latencyMs,
          checkedAt: resCheckedAt,
          errorCategory: httpStatus && httpStatus >= 500 ? 'server_error' : 'unknown',
          errorDetails: `Code: ${queryRes.error.code || 'ERR'} - ${queryRes.error.message}`,
          suggestedAction:
            'Periksa log database Supabase atau klik tombol "Coba Lagi" beberapa saat lagi.',
          httpStatus,
          tableNameUsed: targetTable,
        };
      }

      // 8. Sukses terhubung dan query database nyata berhasil
      return {
        state: 'connected',
        displayStatus: 'Terhubung',
        message:
          'Koneksi ke database PostgreSQL Supabase aktif dan berhasil merespons permintaan data riil.',
        latencyMs,
        checkedAt: resCheckedAt,
        tableNameUsed: targetTable,
      };
    } catch (err: unknown) {
      clearTimeout(timer);
      const latencyMs = Math.max(1, Math.round(performance.now() - start));
      const catchCheckedAt = new Date().toISOString();
      const isAbort =
        controller.signal.aborted ||
        (err as { name?: string })?.name === 'AbortError';

      if (isAbort) {
        return {
          state: 'error',
          displayStatus: 'Gagal Terhubung',
          message: `Waktu permintaan habis (timeout ${Math.round(timeoutMs / 1000)} detik). Server database tidak merespons.`,
          latencyMs,
          checkedAt: catchCheckedAt,
          errorCategory: 'timeout',
          errorDetails:
            'Permintaan kueri dibatalkan oleh AbortController karena melebihi batas waktu maksimal.',
          suggestedAction:
            'Periksa stabilitas koneksi internet Anda atau periksa apakah server Supabase sedang mengalami lonjakan beban.',
        };
      }

      const errMsg = err instanceof Error ? err.message : String(err);
      const errMsgLower = errMsg.toLowerCase();
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      const isNetworkFail =
        errMsgLower.includes('failed to fetch') ||
        errMsgLower.includes('networkerror') ||
        errMsgLower.includes('load failed');
      const isPausedErr =
        errMsgLower.includes('paused') ||
        errMsgLower.includes('503') ||
        errMsgLower.includes('521') ||
        errMsgLower.includes('520');

      if (isPausedErr) {
        return {
          state: 'paused',
          displayStatus: 'Proyek Dijeda',
          message: 'Proyek Supabase berstatus dijeda (paused).',
          latencyMs,
          checkedAt: catchCheckedAt,
          errorCategory: 'project_paused',
          errorDetails: errMsg,
          suggestedAction:
            'Buka Supabase Dashboard resmi (https://supabase.com/dashboard) untuk melanjutkan (resume) proyek database.',
          isPaused: true,
        };
      }

      if (isOffline || isNetworkFail) {
        return {
          state: 'error',
          displayStatus: 'Gagal Terhubung',
          message:
            'Gagal terhubung ke server Supabase. Gangguan koneksi internet atau jaringan.',
          latencyMs,
          checkedAt: catchCheckedAt,
          errorCategory: 'network_offline',
          errorDetails: errMsg,
          suggestedAction:
            'Periksa sambungan internet, kabel LAN, atau Wi-Fi pada perangkat Anda lalu klik "Coba Lagi".',
        };
      }

      return {
        state: 'error',
        displayStatus: 'Gagal Terhubung',
        message: `Kesalahan koneksi Supabase: ${errMsg}`,
        latencyMs,
        checkedAt: catchCheckedAt,
        errorCategory: 'unknown',
        errorDetails: errMsg,
        suggestedAction: 'Klik tombol "Coba Lagi" untuk mengulang pemeriksaan koneksi.',
      };
    }
  },

  /**
   * Melakukan pemeriksaan koneksi dengan mekanisme retry bertahap (gradual/exponential backoff).
   * Membatasi percobaan maksimal (default 3 kali) dan tidak melakukan retry tanpa batas.
   */
  async checkConnectionWithRetry(options?: {
    maxAttempts?: number;
    onAttempt?: (attempt: number, maxAttempts: number, nextDelayMs: number) => void;
    signal?: AbortSignal;
  }): Promise<SupabaseDetailedCheckResult> {
    const maxAttempts = options?.maxAttempts ?? 3;
    let lastResult: SupabaseDetailedCheckResult | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (options?.signal?.aborted) break;

      lastResult = await this.checkConnectionDetailed();

      // Jika sukses terhubung, langsung kembalikan hasil
      if (lastResult.state === 'connected') {
        return lastResult;
      }

      // Jika masalah bersifat permanen konfigurasi atau proyek dijeda, tidak perlu retry berulang
      if (
        lastResult.state === 'unconfigured' ||
        lastResult.state === 'paused' ||
        lastResult.state === 'schema_missing'
      ) {
        return lastResult;
      }

      // Jika bukan percobaan terakhir, tunggu jeda bertahap (1200ms, 2400ms)
      if (attempt < maxAttempts) {
        const nextDelayMs = attempt * 1200;
        if (options?.onAttempt) {
          options.onAttempt(attempt, maxAttempts, nextDelayMs);
        }
        await new Promise((resolve) => setTimeout(resolve, nextDelayMs));
      }
    }

    return (
      lastResult || {
        state: 'error',
        displayStatus: 'Gagal Terhubung',
        message: 'Pemeriksaan koneksi gagal setelah beberapa kali percobaan.',
        latencyMs: 0,
        checkedAt: new Date().toISOString(),
        errorCategory: 'unknown',
      }
    );
  },

  /**
   * Kompatibilitas mundur untuk pemanggil checkConnection yang sudah ada.
   */
  async checkConnection(): Promise<{
    state: SupabaseConnectionState;
    message: string;
    latencyMs?: number;
  }> {
    const detailed = await this.checkConnectionDetailed();
    return {
      state: detailed.state,
      message: detailed.message,
      latencyMs: detailed.latencyMs,
    };
  },

  async fetchAllData(deletedRecords: DeletedRecordEntry[] = []): Promise<{
    ok: boolean;
    message?: string;
    data?: {
      appSettings?: AppSettings;
      classes: ClassRoom[];
      users: UserAccount[];
      exams: ExamPackage[];
      questions: Question[];
      sessions: ExamSession[];
    };
  }> {
    if (!supabase) {
      return { ok: false, message: 'Client Supabase belum dikonfigurasi.' };
    }

    try {
      const [setRes, clsRes, usrRes, stuRes, exmRes, qstRes, sesRes, rekapRes] =
        await Promise.all([
          supabase.from('app_settings').select('*').limit(1),
          supabase.from('classes').select('*').order('nama_kelas', { ascending: true }),
          supabase.from('users').select('*').order('name', { ascending: true }),
          supabase.from('students').select('*').order('name', { ascending: true }),
          supabase.from('exams').select('*').order('created_at', { ascending: false }),
          supabase.from('questions').select('*').order('number', { ascending: true }),
          supabase.from('exam_sessions').select('*').order('started_at', { ascending: false }),
          supabase.from('v_rekap_nilai').select('*'),
        ]);

      const firstErr =
        clsRes.error || usrRes.error || exmRes.error || qstRes.error || sesRes.error;
      if (firstErr) {
        return { ok: false, message: firstErr.message };
      }

      const appSettings =
        !setRes.error && setRes.data && setRes.data.length > 0
          ? mapRowToAppSettings(setRes.data[0] as Record<string, unknown>)
          : undefined;

      // 1. Filter & bersihkan classes berdasarkan tombstone deletedRecords (tanggal & waktu terakhir)
      const rawClasses = (clsRes.data || []).map((r) =>
        mapRowToClass(r as Record<string, unknown>)
      );
      const deletedClassIds: string[] = [];
      const activeClasses = rawClasses.filter((c) => {
        const deleted = isDeletedMoreRecently(
          {
            id: c.id,
            table: 'classes',
            identifier: c.kodeKelas,
            secondaryIdentifier: c.namaKelas,
            name: c.waliKelas,
            updatedAt: c.updatedAt,
          },
          deletedRecords
        );
        if (deleted) deletedClassIds.push(c.id);
        return !deleted;
      });
      if (deletedClassIds.length > 0) {
        await supabase.from('classes').delete().in('id', deletedClassIds);
      }

      // 2. public.users khusus untuk akun aparatur (Admin, Guru, Proktor)
      const rawStaff = (usrRes.data || [])
        .map((r) => mapRowToUser(r as Record<string, unknown>))
        .filter((u) => u.role !== 'siswa');
      const deletedStaffIds: string[] = [];
      const staffList = rawStaff.filter((u) => {
        const deleted = isDeletedMoreRecently(
          {
            id: u.id,
            table: 'users',
            identifier: u.username,
            secondaryIdentifier: u.nomorPeserta,
            name: u.name,
            updatedAt: u.updatedAt,
          },
          deletedRecords
        );
        if (deleted) deletedStaffIds.push(u.id);
        return !deleted;
      });
      if (deletedStaffIds.length > 0) {
        await supabase.from('users').delete().in('id', deletedStaffIds);
      }

      // 3. public.students khusus untuk data siswa peserta ujian lengkap dengan password
      const rawStudents = (!stuRes.error && stuRes.data ? stuRes.data : [])
        .map((r) => mapRowToUser(r as Record<string, unknown>))
        .map((s) => ({ ...s, role: 'siswa' as const }));
      const deletedStudentIds: string[] = [];
      const studentList = rawStudents.filter((s) => {
        const deleted = isDeletedMoreRecently(
          {
            id: s.id,
            table: 'students',
            identifier: s.username,
            secondaryIdentifier: s.nomorPeserta,
            name: s.name,
            updatedAt: s.updatedAt,
          },
          deletedRecords
        );
        if (deleted) deletedStudentIds.push(s.id);
        return !deleted;
      });
      if (deletedStudentIds.length > 0) {
        await supabase.from('exam_sessions').delete().in('student_id', deletedStudentIds);
        await supabase.from('students').delete().in('id', deletedStudentIds);
      }

      const allStudents = [...studentList];
      // Pastikan tidak ada satupun role siswa yatim yang tertinggal di tabel public.users (tanpa memasukkannya kembali ke students agar data siswa yang sudah dihapus seperti Budi tidak muncul lagi)
      const orphanStaffStudentIds = (usrRes.data || [])
        .map((r) => mapRowToUser(r as Record<string, unknown>))
        .filter((u) => u.role === 'siswa' || !['admin', 'guru', 'proktor'].includes(u.role))
        .map((u) => u.id);
      if (orphanStaffStudentIds.length > 0) {
        await supabase.from('users').delete().in('id', orphanStaffStudentIds);
      }
      await supabase.from('users').delete().eq('role', 'siswa');

      // Gabungkan akun untuk indeks sistem di aplikasi
      const mergedUsers = [...staffList, ...allStudents];

      // 4. Filter & bersihkan exams berdasarkan deletedRecords
      const rawExams = (exmRes.data || []).map((r) =>
        mapRowToExam(r as Record<string, unknown>)
      );
      const deletedExamIds: string[] = [];
      const activeExams = rawExams.filter((ex) => {
        const deleted = isDeletedMoreRecently(
          {
            id: ex.id,
            table: 'exams',
            identifier: ex.code,
            name: ex.title,
            updatedAt: ex.updatedAt,
          },
          deletedRecords
        );
        if (deleted) deletedExamIds.push(ex.id);
        return !deleted;
      });
      if (deletedExamIds.length > 0) {
        await supabase.from('exams').delete().in('id', deletedExamIds);
      }

      // 5. Filter & bersihkan questions berdasarkan deletedRecords
      const rawQuestions = (qstRes.data || []).map((r) =>
        mapRowToQuestion(r as Record<string, unknown>)
      );
      const deletedQuestionIds: string[] = [];
      const activeQuestions = rawQuestions.filter((q) => {
        const deleted = isDeletedMoreRecently(
          {
            id: q.id,
            table: 'questions',
            updatedAt: q.updatedAt,
          },
          deletedRecords
        );
        if (deleted) deletedQuestionIds.push(q.id);
        return !deleted;
      });
      if (deletedQuestionIds.length > 0) {
        await supabase.from('questions').delete().in('id', deletedQuestionIds);
      }

      // 6. Gabungkan exam_sessions dan v_rekap_nilai serta integrasikan langsung dengan public.students
      //    Hapus sesi yatim apabila siswanya telah dihapus!
      const rawSessions = (sesRes.data || []).map((r) =>
        mapRowToSession(r as Record<string, unknown>)
      );
      const sessionMap = new Map<string, ExamSession>();
      const deletedOrOrphanSessionIds: string[] = [];

      for (const s of rawSessions) {
        const isSesDeleted =
          isDeletedMoreRecently(
            {
              id: s.id,
              table: 'exam_sessions',
              identifier: s.studentUsername,
              secondaryIdentifier: s.studentNomorPeserta,
              name: s.studentName,
              updatedAt: s.updatedAt,
            },
            deletedRecords
          ) ||
          isDeletedMoreRecently(
            {
              id: s.studentId,
              table: 'students',
              identifier: s.studentUsername,
              secondaryIdentifier: s.studentNomorPeserta,
              name: s.studentName,
              updatedAt: s.updatedAt,
            },
            deletedRecords
          );

        const { session: integrated, matchedStudent } = integrateSessionWithStudents(
          s,
          allStudents
        );

        if (isSesDeleted || (allStudents.length > 0 && !matchedStudent)) {
          deletedOrOrphanSessionIds.push(s.id);
          continue;
        }
        sessionMap.set(integrated.id, integrated);
      }

      if (deletedOrOrphanSessionIds.length > 0) {
        await supabase.from('exam_sessions').delete().in('id', deletedOrOrphanSessionIds);
      }

      // Jika terdapat baris di v_rekap_nilai yang memperkaya data siswa (hanya untuk siswa yang masih aktif di allStudents)
      if (!rekapRes.error && Array.isArray(rekapRes.data)) {
        for (const r of rekapRes.data) {
          const mappedRekap = mapRowToSession(r as Record<string, unknown>);
          if (!mappedRekap.id || deletedOrOrphanSessionIds.includes(mappedRekap.id)) continue;
          const isSesDeleted =
            isDeletedMoreRecently(
              {
                id: mappedRekap.id,
                table: 'exam_sessions',
                identifier: mappedRekap.studentUsername,
                secondaryIdentifier: mappedRekap.studentNomorPeserta,
                name: mappedRekap.studentName,
                updatedAt: mappedRekap.updatedAt,
              },
              deletedRecords
            ) ||
            isDeletedMoreRecently(
              {
                id: mappedRekap.studentId,
                table: 'students',
                identifier: mappedRekap.studentUsername,
                secondaryIdentifier: mappedRekap.studentNomorPeserta,
                name: mappedRekap.studentName,
                updatedAt: mappedRekap.updatedAt,
              },
              deletedRecords
            );
          if (isSesDeleted) continue;

          const existing = sessionMap.get(mappedRekap.id);
          if (existing) {
            const { session: enriched } = integrateSessionWithStudents(
              {
                ...existing,
                studentId: mappedRekap.studentId || existing.studentId,
                studentName: mappedRekap.studentName || existing.studentName,
                studentUsername:
                  mappedRekap.studentUsername || existing.studentUsername,
                studentKelas: mappedRekap.studentKelas || existing.studentKelas,
                studentNomorPeserta:
                  mappedRekap.studentNomorPeserta || existing.studentNomorPeserta,
              },
              allStudents
            );
            sessionMap.set(enriched.id, enriched);
          } else {
            const { session: integrated, matchedStudent } = integrateSessionWithStudents(
              mappedRekap,
              allStudents
            );
            if (matchedStudent) {
              sessionMap.set(integrated.id, integrated);
            }
          }
        }
      }

      return {
        ok: true,
        data: {
          appSettings,
          classes: activeClasses,
          users: mergedUsers,
          exams: activeExams,
          questions: activeQuestions,
          sessions: Array.from(sessionMap.values()),
        },
      };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Gagal memuat data dari Supabase.',
      };
    }
  },

  async syncAllToSupabase(
    payload: {
      appSettings?: AppSettings;
      classes: ClassRoom[];
      users: UserAccount[];
      exams: ExamPackage[];
      questions: Question[];
      sessions: ExamSession[];
    },
    deletedRecords: DeletedRecordEntry[] = []
  ): Promise<{
    ok: boolean;
    message: string;
    reconciledData?: {
      appSettings?: AppSettings;
      classes: ClassRoom[];
      users: UserAccount[];
      exams: ExamPackage[];
      questions: Question[];
      sessions: ExamSession[];
    };
  }> {
    if (!supabase) {
      return {
        ok: false,
        message: 'Variabel VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY belum dikonfigurasi.',
      };
    }

    try {
      // Ambil kondisi terkini di Supabase untuk rekonsiliasi berbasis timestamp (updated_at) & pembersihan data terhapus
      const [remSetRes, remClsRes, remUsrRes, remStuRes, remExmRes, remQstRes, remSesRes] =
        await Promise.all([
          supabase.from('app_settings').select('*').limit(1),
          supabase.from('classes').select('*'),
          supabase.from('users').select('*'),
          supabase.from('students').select('*'),
          supabase.from('exams').select('*'),
          supabase.from('questions').select('*'),
          supabase.from('exam_sessions').select('*'),
        ]);

      // 0. Rekonsiliasi app_settings berdasarkan updated_at terakhir
      let finalAppSettings = payload.appSettings;
      if (finalAppSettings) {
        if (!remSetRes.error && remSetRes.data && remSetRes.data.length > 0) {
          const remoteSet = mapRowToAppSettings(remSetRes.data[0] as Record<string, unknown>);
          if (parseTimestampMs(remoteSet.updatedAt) > parseTimestampMs(finalAppSettings.updatedAt)) {
            finalAppSettings = remoteSet;
          }
        }
        // Jangan auto-insert jika data sudah dihapus (meskipun app_settings biasanya tidak dihapus, kita terapkan pola yang konsisten)
        await resilientUpsert(supabase, 'app_settings', [mapAppSettingsToRow(finalAppSettings)]);
      }

      // 1. Rekonsiliasi classes berdasarkan updated_at terakhir & hapus kelas yang sudah dihapus
      const remoteClasses = (remClsRes.data || []).map((r) =>
        mapRowToClass(r as Record<string, unknown>)
      );
      const localClasses = payload.classes.filter(
        (c) =>
          !isDeletedMoreRecently(
            {
              id: c.id,
              table: 'classes',
              identifier: c.kodeKelas,
              secondaryIdentifier: c.namaKelas,
              name: c.waliKelas,
              updatedAt: c.updatedAt,
            },
            deletedRecords
          )
      );
      const localClassIdSet = new Set(localClasses.map((c) => c.id));
      const classIdsToDelete = remoteClasses
        .filter(
          (rc) =>
            !localClassIdSet.has(rc.id) ||
            isDeletedMoreRecently(
              {
                id: rc.id,
                table: 'classes',
                identifier: rc.kodeKelas,
                secondaryIdentifier: rc.namaKelas,
                name: rc.waliKelas,
                updatedAt: rc.updatedAt,
              },
              deletedRecords
            )
        )
        .map((rc) => rc.id);
      if (classIdsToDelete.length > 0) {
        await supabase.from('classes').delete().in('id', classIdsToDelete);
      }

      const finalClasses = localClasses.map((lc) => {
        const rem = remoteClasses.find((rc) => rc.id === lc.id);
        if (rem && parseTimestampMs(rem.updatedAt) > parseTimestampMs(lc.updatedAt)) {
          return rem;
        }
        return lc;
      });
      if (finalClasses.length > 0) {
        const clsRes = await resilientUpsert(
          supabase,
          'classes',
          finalClasses.map(mapClassToRow)
        );
        if (!clsRes.ok) throw new Error(`Tabel classes: ${clsRes.error}`);
      }

      // 2. Rekonsiliasi public.students berdasarkan updated_at terakhir & hapus siswa yang sudah dihapus
      const remoteStudents = (remStuRes.data || []).map((r) => ({
        ...mapRowToUser(r as Record<string, unknown>),
        role: 'siswa' as const,
      }));
      const studentOnly = payload.users
        .filter((u) => u.role === 'siswa')
        .filter(
          (st) =>
            !isDeletedMoreRecently(
              {
                id: st.id,
                table: 'students',
                identifier: st.username,
                secondaryIdentifier: st.nomorPeserta,
                name: st.name,
                updatedAt: st.updatedAt,
              },
              deletedRecords
            )
        );

      const localStuIdSet = new Set(studentOnly.map((s) => s.id));
      const localStuUsernames = new Set(studentOnly.map((s) => s.username.trim().toLowerCase()));
      const studentIdsToDelete = remoteStudents
        .filter(
          (rs) =>
            (!localStuIdSet.has(rs.id) &&
              !localStuUsernames.has(rs.username.trim().toLowerCase())) ||
            isDeletedMoreRecently(
              {
                id: rs.id,
                table: 'students',
                identifier: rs.username,
                secondaryIdentifier: rs.nomorPeserta,
                name: rs.name,
                updatedAt: rs.updatedAt,
              },
              deletedRecords
            )
        )
        .map((rs) => rs.id);

      if (studentIdsToDelete.length > 0) {
        await supabase.from('exam_sessions').delete().in('student_id', studentIdsToDelete);
        await supabase.from('students').delete().in('id', studentIdsToDelete);
      }

      const finalStudents = studentOnly.map((ls) => {
        const rem = remoteStudents.find(
          (rs) =>
            rs.id === ls.id ||
            rs.username.trim().toLowerCase() === ls.username.trim().toLowerCase()
        );
        if (rem && parseTimestampMs(rem.updatedAt) > parseTimestampMs(ls.updatedAt)) {
          return { ...rem, role: 'siswa' as const };
        }
        return ls;
      });

      if (finalStudents.length > 0) {
        const stuRes = await resilientUpsert(
          supabase,
          'students',
          finalStudents.map(mapStudentToRow)
        );
        if (!stuRes.ok) {
          console.warn('Peringatan tabel students:', stuRes.error);
        }
      }

      // 3. Rekonsiliasi public.users (Khusus Akun Aparatur: Admin, Guru, Proktor) & bersihkan siswa/user terhapus
      const remoteStaff = (remUsrRes.data || []).map((r) =>
        mapRowToUser(r as Record<string, unknown>)
      );
      const staffOnly = payload.users
        .filter((u) => u.role !== 'siswa')
        .filter(
          (stf) =>
            !isDeletedMoreRecently(
              {
                id: stf.id,
                table: 'users',
                identifier: stf.username,
                secondaryIdentifier: stf.nomorPeserta,
                name: stf.name,
                updatedAt: stf.updatedAt,
              },
              deletedRecords
            )
        );

      const localStaffIdSet = new Set(staffOnly.map((u) => u.id));
      const staffIdsToDelete = remoteStaff
        .filter(
          (ru) =>
            ru.role === 'siswa' ||
            !localStaffIdSet.has(ru.id) ||
            isDeletedMoreRecently(
              {
                id: ru.id,
                table: 'users',
                identifier: ru.username,
                secondaryIdentifier: ru.nomorPeserta,
                name: ru.name,
                updatedAt: ru.updatedAt,
              },
              deletedRecords
            )
        )
        .map((ru) => ru.id);

      if (staffIdsToDelete.length > 0) {
        await supabase.from('users').delete().in('id', staffIdsToDelete);
      }
      await supabase.from('users').delete().eq('role', 'siswa');

      const finalStaff = staffOnly.map((lu) => {
        const rem = remoteStaff.find(
          (ru) => ru.id === lu.id && ru.role !== 'siswa'
        );
        if (rem && parseTimestampMs(rem.updatedAt) > parseTimestampMs(lu.updatedAt)) {
          return rem;
        }
        return lu;
      });

      if (finalStaff.length > 0) {
        const usrRes = await resilientUpsert(
          supabase,
          'users',
          finalStaff.map(mapUserToRow)
        );
        if (!usrRes.ok) {
          console.warn('Peringatan tabel users:', usrRes.error);
        }
      }

      // 4. Rekonsiliasi exams berdasarkan updated_at terakhir & hapus ujian terhapus
      const remoteExams = (remExmRes.data || []).map((r) =>
        mapRowToExam(r as Record<string, unknown>)
      );
      const localExams = payload.exams.filter(
        (ex) =>
          !isDeletedMoreRecently(
            {
              id: ex.id,
              table: 'exams',
              identifier: ex.code,
              name: ex.title,
              updatedAt: ex.updatedAt,
            },
            deletedRecords
          )
      );
      const localExamIdSet = new Set(localExams.map((e) => e.id));
      const examIdsToDelete = remoteExams
        .filter(
          (re) =>
            !localExamIdSet.has(re.id) ||
            isDeletedMoreRecently(
              {
                id: re.id,
                table: 'exams',
                identifier: re.code,
                name: re.title,
                updatedAt: re.updatedAt,
              },
              deletedRecords
            )
        )
        .map((re) => re.id);
      if (examIdsToDelete.length > 0) {
        await supabase.from('exams').delete().in('id', examIdsToDelete);
      }

      const finalExams = localExams.map((le) => {
        const rem = remoteExams.find((re) => re.id === le.id);
        if (rem && parseTimestampMs(rem.updatedAt) > parseTimestampMs(le.updatedAt)) {
          return rem;
        }
        return le;
      });
      if (finalExams.length > 0) {
        const exmRes = await resilientUpsert(
          supabase,
          'exams',
          finalExams.map(mapExamToRow)
        );
        if (!exmRes.ok) throw new Error(`Tabel exams: ${exmRes.error}`);
      }

      // 5. Rekonsiliasi questions berdasarkan updated_at terakhir & hapus soal terhapus
      const remoteQuestions = (remQstRes.data || []).map((r) =>
        mapRowToQuestion(r as Record<string, unknown>)
      );
      const localQuestions = payload.questions.filter(
        (q) =>
          !isDeletedMoreRecently(
            {
              id: q.id,
              table: 'questions',
              updatedAt: q.updatedAt,
            },
            deletedRecords
          )
      );
      const localQuestionIdSet = new Set(localQuestions.map((q) => q.id));
      const questionIdsToDelete = remoteQuestions
        .filter(
          (rq) =>
            !localQuestionIdSet.has(rq.id) ||
            isDeletedMoreRecently(
              {
                id: rq.id,
                table: 'questions',
                updatedAt: rq.updatedAt,
              },
              deletedRecords
            )
        )
        .map((rq) => rq.id);
      if (questionIdsToDelete.length > 0) {
        await supabase.from('questions').delete().in('id', questionIdsToDelete);
      }

      const finalQuestions = localQuestions.map((lq) => {
        const rem = remoteQuestions.find((rq) => rq.id === lq.id);
        if (rem && parseTimestampMs(rem.updatedAt) > parseTimestampMs(lq.updatedAt)) {
          return rem;
        }
        return lq;
      });
      if (finalQuestions.length > 0) {
        const qstRes = await resilientUpsert(
          supabase,
          'questions',
          finalQuestions.map(mapQuestionToRow)
        );
        if (!qstRes.ok) throw new Error(`Tabel questions: ${qstRes.error}`);
      }

      // 6. Rekonsiliasi exam_sessions berdasarkan updated_at terakhir & hapus sesi dari siswa yang sudah dihapus
      const remoteSessions = (remSesRes.data || []).map((r) =>
        mapRowToSession(r as Record<string, unknown>)
      );
      const validLocalSessions = payload.sessions.filter((s) => {
        const isDeleted =
          isDeletedMoreRecently(
            {
              id: s.id,
              table: 'exam_sessions',
              identifier: s.studentUsername,
              secondaryIdentifier: s.studentNomorPeserta,
              name: s.studentName,
              updatedAt: s.updatedAt,
            },
            deletedRecords
          ) ||
          isDeletedMoreRecently(
            {
              id: s.studentId,
              table: 'students',
              identifier: s.studentUsername,
              secondaryIdentifier: s.studentNomorPeserta,
              name: s.studentName,
              updatedAt: s.updatedAt,
            },
            deletedRecords
          );
        if (isDeleted) return false;
        const matched = findMatchingStudentForSession(s, finalStudents);
        return Boolean(matched);
      });

      const localSesIdSet = new Set(validLocalSessions.map((s) => s.id));
      const sessionIdsToDelete = remoteSessions
        .filter((rs) => {
          const matchedStu = findMatchingStudentForSession(rs, finalStudents);
          return (
            !localSesIdSet.has(rs.id) ||
            !matchedStu ||
            isDeletedMoreRecently(
              {
                id: rs.id,
                table: 'exam_sessions',
                identifier: rs.studentUsername,
                secondaryIdentifier: rs.studentNomorPeserta,
                name: rs.studentName,
                updatedAt: rs.updatedAt,
              },
              deletedRecords
            ) ||
            isDeletedMoreRecently(
              {
                id: rs.studentId,
                table: 'students',
                identifier: rs.studentUsername,
                secondaryIdentifier: rs.studentNomorPeserta,
                name: rs.studentName,
                updatedAt: rs.updatedAt,
              },
              deletedRecords
            )
          );
        })
        .map((rs) => rs.id);

      if (sessionIdsToDelete.length > 0) {
        await supabase.from('exam_sessions').delete().in('id', sessionIdsToDelete);
      }

      const finalSessionsToSync = validLocalSessions.map((ls) => {
        const rem = remoteSessions.find((rs) => rs.id === ls.id);
        if (rem && parseTimestampMs(rem.updatedAt) > parseTimestampMs(ls.updatedAt)) {
          return rem;
        }
        return ls;
      });

      let syncedSessionsResult: ExamSession[] = finalSessionsToSync;
      if (finalSessionsToSync.length > 0) {
        const batchRes = await this.upsertSessionsBatch(
          finalSessionsToSync,
          [...finalStaff, ...finalStudents],
          deletedRecords
        );
        if (!batchRes.ok && batchRes.error) {
          throw new Error(`Tabel exam_sessions: ${batchRes.error}`);
        }
        syncedSessionsResult = batchRes.syncedSessions;
      }

      return {
        ok: true,
        message: `Sinkronisasi mutakhir berhasil (berdasarkan timestamp updated_at terakhir): ${finalClasses.length} kelas, ${finalStudents.length} siswa (students), ${finalStaff.length} aparatur (users), ${finalExams.length} ujian, ${finalQuestions.length} soal, dan ${syncedSessionsResult.length} nilai ujian.`,
        reconciledData: {
          appSettings: finalAppSettings,
          classes: finalClasses,
          users: [...finalStaff, ...finalStudents],
          exams: finalExams,
          questions: finalQuestions,
          sessions: syncedSessionsResult,
        },
      };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat menyinkronkan data ke Supabase.',
      };
    }
  },

  // Individual Entity Persistence Helpers
  async upsertAppSettings(settings: AppSettings) {
    if (!supabase) return;
    await resilientUpsert(supabase, 'app_settings', [mapAppSettingsToRow(settings)]);
  },

  async upsertClass(cls: ClassRoom) {
    if (!supabase) return;
    await resilientUpsert(supabase, 'classes', [mapClassToRow(cls)]);
  },

  async deleteClass(id: string, clsHint?: Partial<ClassRoom>) {
    if (!supabase) return;
    await supabase.from('classes').delete().eq('id', id);
    if (clsHint?.kodeKelas) {
      await supabase.from('classes').delete().eq('kode_kelas', clsHint.kodeKelas);
    }
    if (clsHint?.namaKelas) {
      await supabase.from('classes').delete().eq('nama_kelas', clsHint.namaKelas);
    }
  },

  async upsertUser(user: UserAccount) {
    if (!supabase) return;
    if (user.role === 'siswa') {
      await supabase.from('users').delete().eq('id', user.id);
      await resilientUpsert(supabase, 'students', [mapStudentToRow(user)]);
    } else {
      await supabase.from('users').delete().eq('id', user.id);
      await supabase.from('students').delete().eq('id', user.id);
      await resilientUpsert(supabase, 'users', [mapUserToRow(user)]);
    }
  },

  async bulkUpsertUsers(usersList: UserAccount[]) {
    if (!supabase || usersList.length === 0) return;
    const studentsList = usersList.filter((u) => u.role === 'siswa');
    const staffList = usersList.filter((u) => u.role !== 'siswa');
    if (studentsList.length > 0) {
      await resilientUpsert(supabase, 'students', studentsList.map(mapStudentToRow));
    }
    if (staffList.length > 0) {
      await resilientUpsert(supabase, 'users', staffList.map(mapUserToRow));
    }
  },

  async authenticateStudentDirectly(usernameOrNoPeserta: string): Promise<UserAccount | null> {
    if (!supabase) return null;
    try {
      const clean = usernameOrNoPeserta.trim().toLowerCase();
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .or(`username.ilike.${clean},nomor_peserta.ilike.${clean}`)
        .limit(1);
      if (!error && data && data.length > 0) {
        return { ...mapRowToUser(data[0] as Record<string, unknown>), role: 'siswa' };
      }
    } catch {
      // ignore
    }
    return null;
  },

  async authenticateStaffDirectly(usernameOrNip: string): Promise<UserAccount | null> {
    if (!supabase) return null;
    try {
      const clean = usernameOrNip.trim().toLowerCase();
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .or(`username.ilike.${clean},nomor_peserta.ilike.${clean}`)
        .limit(1);
      if (!error && data && data.length > 0) {
        const user = mapRowToUser(data[0] as Record<string, unknown>);
        if (user.role !== 'siswa') {
          return user;
        }
      }
    } catch {
      // ignore
    }
    return null;
  },

  async deleteUser(id: string, userHint?: Partial<UserAccount>) {
    if (!supabase) return;
    try {
      const tasks: PromiseLike<unknown>[] = [
        supabase.from('exam_sessions').delete().eq('student_id', id),
        supabase.from('users').delete().eq('id', id),
        supabase.from('students').delete().eq('id', id),
      ];
      if (userHint?.username) {
        const cleanU = userHint.username.trim();
        if (cleanU) {
          tasks.push(
            supabase.from('exam_sessions').delete().ilike('student_username', cleanU),
            supabase.from('users').delete().ilike('username', cleanU),
            supabase.from('students').delete().ilike('username', cleanU)
          );
        }
      }
      if (userHint?.nomorPeserta) {
        const cleanNo = userHint.nomorPeserta.trim();
        if (cleanNo) {
          tasks.push(
            supabase.from('exam_sessions').delete().ilike('student_nomor_peserta', cleanNo),
            supabase.from('users').delete().ilike('nomor_peserta', cleanNo),
            supabase.from('students').delete().ilike('nomor_peserta', cleanNo)
          );
        }
      }
      if (userHint?.name && userHint.role === 'siswa') {
        const cleanName = userHint.name.trim();
        if (cleanName) {
          tasks.push(
            supabase.from('exam_sessions').delete().ilike('student_name', cleanName),
            supabase.from('students').delete().ilike('name', cleanName)
          );
        }
      }
      await Promise.all(tasks);
    } catch (err) {
      console.warn('deleteUser error:', err);
    }
  },

  async bulkDeleteUsers(ids: string[], userHints?: UserAccount[]) {
    if (!supabase || ids.length === 0) return;
    try {
      await supabase.from('exam_sessions').delete().in('student_id', ids);
      await Promise.all([
        supabase.from('users').delete().in('id', ids),
        supabase.from('students').delete().in('id', ids),
      ]);
      if (userHints && userHints.length > 0) {
        const usernames = userHints.map((u) => u.username.trim()).filter(Boolean);
        const nomorPesertas = userHints.map((u) => u.nomorPeserta.trim()).filter(Boolean);
        if (usernames.length > 0) {
          await Promise.all([
            supabase.from('exam_sessions').delete().in('student_username', usernames),
            supabase.from('users').delete().in('username', usernames),
            supabase.from('students').delete().in('username', usernames),
          ]);
        }
        if (nomorPesertas.length > 0) {
          await Promise.all([
            supabase.from('exam_sessions').delete().in('student_nomor_peserta', nomorPesertas),
            supabase.from('users').delete().in('nomor_peserta', nomorPesertas),
            supabase.from('students').delete().in('nomor_peserta', nomorPesertas),
          ]);
        }
      }
    } catch (err) {
      console.warn('bulkDeleteUsers error:', err);
    }
  },

  async clearOrphanedStudentUsers(): Promise<{ ok: boolean; purgedCount: number; message: string }> {
    if (!supabase) {
      return { ok: false, purgedCount: 0, message: 'Supabase belum dikonfigurasi.' };
    }
    try {
      const { data: allUsers, error: fetchErr } = await supabase.from('users').select('*');
      if (fetchErr) {
        return { ok: false, purgedCount: 0, message: fetchErr.message };
      }

      const invalidUsers = (allUsers || []).filter(
        (u: Record<string, unknown>) => !['admin', 'guru', 'proktor'].includes(String(u.role ?? ''))
      );
      const invalidIds = invalidUsers.map((u: Record<string, unknown>) => String(u.id ?? '')).filter(Boolean);

      if (invalidIds.length > 0) {
        await supabase.from('users').delete().in('id', invalidIds);
      }
      await supabase.from('users').delete().eq('role', 'siswa');

      // Bersihkan juga sesi ujian yatim di exam_sessions yang siswanya sudah dihapus dari tabel students
      const [{ data: stuRows }, { data: sesRows }] = await Promise.all([
        supabase.from('students').select('*'),
        supabase.from('exam_sessions').select('*'),
      ]);
      const activeStudents = (stuRows || []).map((r) => ({
        ...mapRowToUser(r as Record<string, unknown>),
        role: 'siswa' as const,
      }));
      const orphanSessionIds = (sesRows || [])
        .map((r) => mapRowToSession(r as Record<string, unknown>))
        .filter((s) => !findMatchingStudentForSession(s, activeStudents))
        .map((s) => s.id);

      if (orphanSessionIds.length > 0) {
        await supabase.from('exam_sessions').delete().in('id', orphanSessionIds);
      }

      const totalPurged = invalidIds.length + orphanSessionIds.length;
      if (totalPurged === 0) {
        return {
          ok: true,
          purgedCount: 0,
          message: 'Tabel users dan exam_sessions bersih dari data siswa yatim atau role invalid.',
        };
      }

      return {
        ok: true,
        purgedCount: totalPurged,
        message: `Berhasil membersihkan permanen ${invalidIds.length} data siswa yatim di tabel users dan ${orphanSessionIds.length} sesi ujian yatim.`,
      };
    } catch (err) {
      return {
        ok: false,
        purgedCount: 0,
        message: err instanceof Error ? err.message : 'Gagal membersihkan data yatim.',
      };
    }
  },

  async upsertExam(exam: ExamPackage) {
    if (!supabase) return;
    await resilientUpsert(supabase, 'exams', [mapExamToRow(exam)]);
  },

  async deleteExam(id: string) {
    if (!supabase) return;
    await supabase.from('exam_sessions').delete().eq('exam_id', id);
    await supabase.from('exams').delete().eq('id', id);
  },

  async upsertQuestion(q: Question) {
    if (!supabase) return;
    await resilientUpsert(supabase, 'questions', [mapQuestionToRow(q)]);
  },

  async upsertQuestions(questions: Question[]) {
    if (!supabase || questions.length === 0) return;
    await resilientUpsert(supabase, 'questions', questions.map(mapQuestionToRow));
  },

  async deleteQuestion(id: string) {
    if (!supabase) return;
    await supabase.from('questions').delete().eq('id', id);
  },

  async upsertSession(
    s: ExamSession,
    studentContext?: UserAccount
  ): Promise<{ ok: boolean; session: ExamSession; error?: string }> {
    if (!supabase) {
      return {
        ok: false,
        session: s,
        error: 'Client Supabase belum dikonfigurasi.',
      };
    }

    let resolvedSession: ExamSession = {
      ...s,
      updatedAt: s.updatedAt || new Date().toISOString(),
    };

    try {
      // 1. Cari data siswa di tabel public.students agar student_id terintegrasi dengan v_rekap_nilai
      const cleanUsername = (s.studentUsername || '').trim();
      const cleanNoPeserta = (s.studentNomorPeserta || '').trim();
      const orConditions: string[] = [`id.eq.${s.studentId}`];
      if (cleanUsername) orConditions.push(`username.ilike.${cleanUsername}`);
      if (cleanNoPeserta) orConditions.push(`nomor_peserta.ilike.${cleanNoPeserta}`);

      const { data: matchedStu } = await supabase
        .from('students')
        .select('*')
        .or(orConditions.join(','))
        .limit(1);

      let targetStudentAccount: UserAccount;

      if (matchedStu && matchedStu.length > 0) {
        const stuRow = matchedStu[0] as Record<string, unknown>;
        targetStudentAccount = {
          ...mapRowToUser(stuRow),
          role: 'siswa',
        };
        resolvedSession = {
          ...resolvedSession,
          studentId: targetStudentAccount.id,
          studentName: targetStudentAccount.name || resolvedSession.studentName,
          studentUsername:
            targetStudentAccount.username || resolvedSession.studentUsername,
          studentKelas:
            targetStudentAccount.kelas || resolvedSession.studentKelas,
          studentNomorPeserta:
            targetStudentAccount.nomorPeserta ||
            resolvedSession.studentNomorPeserta,
        };
      } else if (studentContext) {
        // Hanya daftarkan ke public.students apabila ada konteks siswa aktif (bukan sesi yatim dari siswa yang sudah dihapus)
        targetStudentAccount = { ...studentContext, role: 'siswa' };
        await resilientUpsert(supabase, 'students', [
          mapStudentToRow(targetStudentAccount),
        ]);
      }

      // 2. Upsert ke tabel exam_sessions (JANGAN PERNAH memasukkan role siswa ke public.users!)
      let sesRes = await resilientUpsert(supabase, 'exam_sessions', [
        mapSessionToRow(resolvedSession),
      ]);

      if (!sesRes.ok) {
        // Coba jalankan perbaikan DDL untuk FK -> public.students secara otomatis via RPC
        try {
          await supabase.rpc('exec_sql', { sql: REKAP_NILAI_MIGRATION_SQL });
        } catch {
          // Abaikan jika fungsi RPC belum dibuat
        }

        sesRes = await resilientUpsert(supabase, 'exam_sessions', [
          mapSessionToRow(resolvedSession),
        ]);
      }

      return {
        ok: sesRes.ok,
        session: resolvedSession,
        error: sesRes.error,
      };
    } catch (err) {
      return {
        ok: false,
        session: resolvedSession,
        error: err instanceof Error ? err.message : 'Gagal menyimpan sesi nilai.',
      };
    }
  },

  async upsertSessionsBatch(
    sessionsList: ExamSession[],
    knownUsers: UserAccount[] = [],
    deletedRecords: DeletedRecordEntry[] = []
  ): Promise<{
    ok: boolean;
    syncedSessions: ExamSession[];
    error?: string;
  }> {
    if (!supabase) {
      return {
        ok: false,
        syncedSessions: sessionsList,
        error: 'Client Supabase belum dikonfigurasi.',
      };
    }
    if (sessionsList.length === 0) {
      return { ok: true, syncedSessions: [] };
    }

    try {
      // Ambil daftar siswa terkini dari public.students untuk memastikan relasi student_id akurat
      const { data: dbStudentsData } = await supabase.from('students').select('*');
      const dbStudents: UserAccount[] = (dbStudentsData || [])
        .map((r) => ({
          ...mapRowToUser(r as Record<string, unknown>),
          role: 'siswa' as const,
        }))
        .filter(
          (st) =>
            !isDeletedMoreRecently(
              {
                id: st.id,
                table: 'students',
                identifier: st.username,
                secondaryIdentifier: st.nomorPeserta,
                name: st.name,
                updatedAt: st.updatedAt,
              },
              deletedRecords
            )
        );

      const combinedStudents = [
        ...dbStudents,
        ...knownUsers
          .filter((u) => u.role === 'siswa')
          .filter(
            (ku) =>
              !isDeletedMoreRecently(
                {
                  id: ku.id,
                  table: 'students',
                  identifier: ku.username,
                  secondaryIdentifier: ku.nomorPeserta,
                  name: ku.name,
                  updatedAt: ku.updatedAt,
                },
                deletedRecords
              ) &&
              !dbStudents.some(
                (dbs) =>
                  dbs.id === ku.id ||
                  dbs.username.toLowerCase() === ku.username.toLowerCase() ||
                  dbs.nomorPeserta.toLowerCase() === ku.nomorPeserta.toLowerCase()
              )
          ),
      ];

      const studentsToEnsure = new Map<string, UserAccount>();
      const reconciledSessions: ExamSession[] = [];
      const orphanedSessionIds: string[] = [];

      for (const ses of sessionsList) {
        const isSesDeleted =
          isDeletedMoreRecently(
            {
              id: ses.id,
              table: 'exam_sessions',
              identifier: ses.studentUsername,
              secondaryIdentifier: ses.studentNomorPeserta,
              name: ses.studentName,
              updatedAt: ses.updatedAt,
            },
            deletedRecords
          ) ||
          isDeletedMoreRecently(
            {
              id: ses.studentId,
              table: 'students',
              identifier: ses.studentUsername,
              secondaryIdentifier: ses.studentNomorPeserta,
              name: ses.studentName,
              updatedAt: ses.updatedAt,
            },
            deletedRecords
          );

        if (isSesDeleted) {
          orphanedSessionIds.push(ses.id);
          continue;
        }

        const { session: integrated, matchedStudent } =
          integrateSessionWithStudents(ses, combinedStudents);
        if (matchedStudent) {
          studentsToEnsure.set(matchedStudent.id, matchedStudent);
          reconciledSessions.push({
            ...integrated,
            updatedAt: integrated.updatedAt || new Date().toISOString(),
          });
        } else {
          // Jangan pernah membuat kembali (resurrect) siswa yang sudah dihapus dari sesi yatim!
          orphanedSessionIds.push(ses.id);
        }
      }

      if (orphanedSessionIds.length > 0) {
        await supabase.from('exam_sessions').delete().in('id', orphanedSessionIds);
      }

      if (reconciledSessions.length === 0) {
        return { ok: true, syncedSessions: [] };
      }

      const studentRows = Array.from(studentsToEnsure.values()).map(mapStudentToRow);
      if (studentRows.length > 0) {
        await resilientUpsert(supabase, 'students', studentRows);
      }

      // Upsert seluruh sesi ke public.exam_sessions (TANPA menyentuh public.users!)
      let sesRes = await resilientUpsert(
        supabase,
        'exam_sessions',
        reconciledSessions.map(mapSessionToRow)
      );

      if (!sesRes.ok) {
        try {
          await supabase.rpc('exec_sql', { sql: REKAP_NILAI_MIGRATION_SQL });
        } catch {
          // Abaikan bila RPC tidak tersedia
        }

        sesRes = await resilientUpsert(
          supabase,
          'exam_sessions',
          reconciledSessions.map(mapSessionToRow)
        );

        if (!sesRes.ok) {
          const singleResults: ExamSession[] = [];
          let lastSingleErr: string | undefined;
          let anyOk = false;
          for (const item of reconciledSessions) {
            const single = await this.upsertSession(
              item,
              studentsToEnsure.get(item.studentId)
            );
            singleResults.push(single.session);
            if (single.ok) {
              anyOk = true;
            } else {
              lastSingleErr = single.error;
            }
          }
          return {
            ok: anyOk,
            syncedSessions: singleResults,
            error: anyOk ? undefined : lastSingleErr,
          };
        }
      }

      return {
        ok: true,
        syncedSessions: reconciledSessions,
      };
    } catch (err) {
      return {
        ok: false,
        syncedSessions: sessionsList,
        error:
          err instanceof Error
            ? err.message
            : 'Gagal menyinkronkan kumpulan nilai ke Supabase.',
      };
    }
  },

  async deleteSession(id: string) {
    if (!supabase) return;
    await supabase.from('exam_sessions').delete().eq('id', id);
  },

  // Supabase Storage ('app-file' / 'app-files' bucket with automatic folder per Paket Ujian & Bank Soal)
  async uploadQuestionPhoto(
    file: File,
    params: {
      examCode: string;
      examTitle?: string;
      bankSoalName?: string;
      userId?: string;
    }
  ): Promise<{
    ok: boolean;
    url: string;
    storagePath: string;
    bucket: string;
    folderPath: string;
    message: string;
  }> {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const baseName = sanitizeStorageSegment(
      file.name.replace(/\.[^/.]+$/, ''),
      'foto-soal'
    );
    const uniqueFileName = `${Date.now()}_${baseName}.${ext}`;

    // Check if there is an active Supabase Auth user to prefix with auth.uid() if RLS requires it
    let authUid: string | undefined;
    if (supabase) {
      try {
        const { data: authData } = await supabase.auth.getUser();
        if (authData?.user?.id) {
          authUid = authData.user.id;
        }
      } catch {
        // Ignore if no Supabase Auth session
      }
    }

    const baseFolderPath = buildExamBankSoalFolder({
      examCode: params.examCode,
      examTitle: params.examTitle,
      bankSoalName: params.bankSoalName,
    });

    const candidateFolderPaths = authUid
      ? [`${authUid}/${baseFolderPath}`, baseFolderPath]
      : params.userId
      ? [baseFolderPath, `${params.userId}/${baseFolderPath}`]
      : [baseFolderPath];

    if (supabase) {
      // Try bucket 'app-file' first (as requested), then 'app-files'
      const candidateBuckets = ['app-file', 'app-files'];
      for (const bucketName of candidateBuckets) {
        for (const folderCandidate of candidateFolderPaths) {
          const fullObjectPath = `${folderCandidate}/${uniqueFileName}`;
          const { error: uploadErr } = await supabase.storage
            .from(bucketName)
            .upload(fullObjectPath, file, {
              cacheControl: '3600',
              upsert: true,
              contentType: file.type || 'image/jpeg',
            });

          if (!uploadErr) {
            // Try signed URL first (works for both private and public buckets), fallback to publicUrl
            const { data: signedData } = await supabase.storage
              .from(bucketName)
              .createSignedUrl(fullObjectPath, 60 * 60 * 24 * 365);

            if (signedData?.signedUrl) {
              return {
                ok: true,
                url: signedData.signedUrl,
                storagePath: `${bucketName}/${fullObjectPath}`,
                bucket: bucketName,
                folderPath: folderCandidate,
                message: `Foto berhasil diunggah ke bucket '${bucketName}' pada folder otomatis: ${folderCandidate}/`,
              };
            }

            const { data: pubData } = supabase.storage
              .from(bucketName)
              .getPublicUrl(fullObjectPath);

            return {
              ok: true,
              url: pubData.publicUrl,
              storagePath: `${bucketName}/${fullObjectPath}`,
              bucket: bucketName,
              folderPath: folderCandidate,
              message: `Foto berhasil disimpan ke bucket '${bucketName}' (${folderCandidate}/)`,
            };
          }
        }
      }
    }

    // Fallback to local Data URL if Supabase env/bucket is not yet reachable so the image works immediately
    const dataUrl = await readFileAsDataUrl(file);
    const fullObjectPath = `${baseFolderPath}/${uniqueFileName}`;
    return {
      ok: true,
      url: dataUrl,
      storagePath: `app-file/${fullObjectPath}`,
      bucket: 'app-file',
      folderPath: baseFolderPath,
      message: supabase
        ? `Folder otomatis 'app-file/${baseFolderPath}/' telah disiapkan dan foto dilampirkan.`
        : `Folder otomatis 'app-file/${baseFolderPath}/' disiapkan (hubungkan Supabase untuk sinkronisasi bucket cloud).`,
    };
  },

  async deleteQuestionPhoto(storagePath?: string) {
    if (!supabase || !storagePath) return;
    const parts = storagePath.split('/');
    if (parts.length < 2) return;
    const bucketName = parts[0];
    const objectPath = parts.slice(1).join('/');
    if (bucketName === 'app-file' || bucketName === 'app-files') {
      await supabase.storage.from(bucketName).remove([objectPath]);
    }
  },

  async uploadOwnFile(userId: string, file: File) {
    if (!supabase) {
      return { ok: false, message: 'Client Supabase belum dikonfigurasi.' };
    }
    const filePath = `${userId}/${file.name}`;
    const { error } = await supabase.storage
      .from('app-files')
      .upload(filePath, file, { upsert: true });
    if (error) {
      return { ok: false, message: error.message };
    }
    return { ok: true, path: filePath };
  },

  async listOwnFiles(userId: string) {
    if (!supabase) return [];
    const { data } = await supabase.storage.from('app-files').list(userId);
    return data || [];
  },

  async deleteOwnFile(userId: string, fileName: string) {
    if (!supabase) return;
    await supabase.storage.from('app-files').remove([`${userId}/${fileName}`]);
  },

  async broadcastRealtimePing(senderName: string = 'Admin'): Promise<{ ok: boolean; message: string }> {
    if (!supabase) {
      return { ok: false, message: 'Client Supabase belum dikonfigurasi.' };
    }
    try {
      const channel = supabase.channel('cbt-live-sync');
      await channel.send({
        type: 'broadcast',
        event: 'cbt-realtime-ping',
        payload: {
          sender: senderName,
          timestamp: new Date().toISOString(),
          message: `Sinyal realtime dari ${senderName} diterima.`,
        },
      });
      return { ok: true, message: 'Sinyal realtime ping berhasil disiarkan ke seluruh klien.' };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Gagal menyiarkan sinyal realtime ping.',
      };
    }
  },
};

// ============================================================================
// SCHEMA METADATA & MIGRATION SQL FOR ADMIN INSPECTOR
// ============================================================================

export interface TableColumnDef {
  name: string;
  type: string;
  constraints: string;
  description: string;
}

export interface SupabaseTableSchemaInfo {
  tableName: string;
  menuName: string;
  description: string;
  columns: TableColumnDef[];
}

export const SUPABASE_TABLES_METADATA: SupabaseTableSchemaInfo[] = [
  {
    tableName: 'public.app_settings',
    menuName: 'Menu Pengaturan Aplikasi & Sekolah',
    description:
      'Menyimpan konfigurasi identitas aplikasi CBT, nama sekolah, NPSN, alamat instansi, kepala sekolah, tahun ajaran, judul kartu ujian, serta prefix auto-increment nomor peserta.',
    columns: [
      { name: 'id', type: 'TEXT', constraints: "PRIMARY KEY DEFAULT 'default'", description: 'ID konfigurasi tunggal aplikasi' },
      { name: 'app_name', type: 'TEXT', constraints: 'NOT NULL', description: 'Nama aplikasi CBT (contoh: NusantaraCBT)' },
      { name: 'app_subtitle', type: 'TEXT', constraints: 'NOT NULL', description: 'Tagline / subjudul aplikasi pada halaman login & kop' },
      { name: 'school_name', type: 'TEXT', constraints: 'NOT NULL', description: 'Nama resmi satuan pendidikan penyelenggara' },
      { name: 'npsn', type: 'TEXT', constraints: 'NOT NULL', description: 'Nomor Pokok Sekolah Nasional (NPSN)' },
      { name: 'school_address', type: 'TEXT', constraints: 'NOT NULL', description: 'Alamat lengkap sekolah untuk kop Kartu Ujian & Laporan Nilai' },
      { name: 'academic_year', type: 'TEXT', constraints: 'NOT NULL', description: 'Tahun pelajaran aktif (contoh: 2026/2027)' },
      { name: 'semester', type: 'TEXT', constraints: "CHECK ('Ganjil','Genap')", description: 'Semester berjalan' },
      { name: 'principal_name', type: 'TEXT', constraints: 'NOT NULL', description: 'Nama Kepala Sekolah / Ketua Panitia pengesah dokumen' },
      { name: 'principal_nip', type: 'TEXT', constraints: 'NOT NULL', description: 'NIP Kepala Sekolah / Ketua Panitia' },
      { name: 'exam_card_title', type: 'TEXT', constraints: 'NOT NULL', description: 'Judul tajuk pada cetak Kartu Peserta Ujian' },
      { name: 'student_no_prefix', type: 'TEXT', constraints: "DEFAULT '26-01-0104-'", description: 'Prefix awalan untuk auto-increment nomor peserta siswa' },
      { name: 'default_kkm', type: 'NUMERIC(5,2)', constraints: 'DEFAULT 75', description: 'Standar KKM default satuan pendidikan' },
      { name: 'city_signature', type: 'TEXT', constraints: "DEFAULT 'Jakarta'", description: 'Kota tempat pengesahan tanda tangan laporan & kartu' },
      { name: 'enable_alert_student_enter', type: 'BOOLEAN', constraints: 'DEFAULT TRUE', description: 'Aktifkan notifikasi pop-up saat siswa masuk ujian' },
      { name: 'enable_alert_student_completed', type: 'BOOLEAN', constraints: 'DEFAULT TRUE', description: 'Aktifkan notifikasi pop-up saat siswa menyelesaikan ujian' },
      { name: 'enable_alert_student_tab_switch', type: 'BOOLEAN', constraints: 'DEFAULT TRUE', description: 'Aktifkan notifikasi pop-up saat siswa berpindah tab browser' },
      { name: 'updated_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT NOW()', description: 'Waktu pembaruan konfigurasi terakhir' },
    ],
  },
  {
    tableName: 'public.classes',
    menuName: 'Menu Data Kelas',
    description:
      'Menyimpan master data Rombongan Belajar (Rombel), tingkat kelas, peminatan jurusan, wali kelas, ruang lab CBT, dan kuota kursi.',
    columns: [
      { name: 'id', type: 'TEXT', constraints: 'PRIMARY KEY', description: 'ID unik rombel (contoh: kls-xii-mipa-1)' },
      { name: 'kode_kelas', type: 'TEXT', constraints: 'NOT NULL UNIQUE', description: 'Kode standar rombel (contoh: KLS-XII-MIPA-1)' },
      { name: 'nama_kelas', type: 'TEXT', constraints: 'NOT NULL UNIQUE', description: 'Nama kelas (contoh: XII MIPA 1)' },
      { name: 'tingkat', type: 'TEXT', constraints: "CHECK ('X','XI','XII')", description: 'Tingkat kelas satuan pendidikan' },
      { name: 'jurusan', type: 'TEXT', constraints: "CHECK ('MIPA','IPS','Bahasa','Umum')", description: 'Peminatan akademik rombel' },
      { name: 'wali_kelas', type: 'TEXT', constraints: 'NOT NULL', description: 'Nama lengkap dan gelar wali kelas' },
      { name: 'ruang_ujian', type: 'TEXT', constraints: 'NOT NULL', description: 'Lokasi laboratorium komputer ujian CBT' },
      { name: 'kapasitas', type: 'INTEGER', constraints: 'DEFAULT 36', description: 'Daya tampung maksimal kursi peserta' },
      { name: 'tahun_ajaran', type: 'TEXT', constraints: "DEFAULT '2026/2027'", description: 'Periode tahun akademik aktif' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT NOW()', description: 'Waktu pembuatan baris data' },
      { name: 'updated_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT NOW()', description: 'Waktu pembaruan terakhir otomatis' },
    ],
  },
  {
    tableName: 'public.students',
    menuName: 'Menu Data Siswa (Struktur Mirip public.users + Kolom Password)',
    description:
      'Menyimpan data akun peserta didik (Siswa) dengan struktur kolom yang identik dengan public.users ditambah kolom password khusus untuk login ujian CBT siswa.',
    columns: [
      { name: 'id', type: 'TEXT', constraints: 'PRIMARY KEY', description: 'ID unik siswa (contoh: usr-siswa-01)' },
      { name: 'auth_user_id', type: 'UUID', constraints: 'UNIQUE FK -> auth.users(id) NULLABLE', description: 'Relasi opsional ke Supabase Auth (auth.users)' },
      { name: 'username', type: 'TEXT', constraints: 'NOT NULL UNIQUE', description: 'NISN / Username login siswa' },
      { name: 'password', type: 'TEXT', constraints: 'NOT NULL', description: 'Password login CBT khusus untuk akun siswa' },
      { name: 'name', type: 'TEXT', constraints: 'NOT NULL', description: 'Nama lengkap peserta didik' },
      { name: 'role', type: 'TEXT', constraints: "CHECK ('siswa') DEFAULT 'siswa'", description: 'Peran pengguna tetap sebagai siswa' },
      { name: 'kelas', type: 'TEXT', constraints: 'NOT NULL', description: 'Nama kelas / rombel siswa (contoh: XII MIPA 1)' },
      { name: 'nomor_peserta', type: 'TEXT', constraints: 'NOT NULL UNIQUE', description: 'Nomor kartu peserta ujian CBT (contoh: 26-01-0104-001)' },
      { name: 'jenis_kelamin', type: 'TEXT', constraints: "CHECK ('L','P')", description: 'Jenis kelamin siswa (Laki-laki / Perempuan)' },
      { name: 'sekolah', type: 'TEXT', constraints: 'NOT NULL', description: 'Nama satuan pendidikan asal peserta' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT NOW()', description: 'Waktu pembuatan data siswa' },
      { name: 'updated_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT NOW()', description: 'Waktu pembaruan terakhir' },
    ],
  },
  {
    tableName: 'public.users',
    menuName: 'Menu Manajemen User (Admin, Guru, Proktor + Kolom Password)',
    description:
      'Menyimpan akun aparatur penyelenggara ujian (Admin, Guru, dan Proktor) beserta kolom password login, peran hak akses, NIP/Kode Otorisasi, dan penugasan.',
    columns: [
      { name: 'id', type: 'TEXT', constraints: 'PRIMARY KEY', description: 'ID unik pengguna (contoh: usr-admin-01, usr-guru-01)' },
      { name: 'auth_user_id', type: 'UUID', constraints: 'UNIQUE FK -> auth.users(id) NULLABLE', description: 'Relasi opsional ke sistem autentikasi Supabase Auth (auth.users)' },
      { name: 'username', type: 'TEXT', constraints: 'NOT NULL UNIQUE', description: 'Username / NIP untuk Admin, Guru, atau Proktor' },
      { name: 'password', type: 'TEXT', constraints: "NOT NULL DEFAULT 'CBT-2026*'", description: 'Password login untuk akun Admin, Guru, Proktor' },
      { name: 'name', type: 'TEXT', constraints: 'NOT NULL', description: 'Nama lengkap dan gelar Admin / Guru / Proktor' },
      { name: 'role', type: 'TEXT', constraints: "CHECK ('admin','guru','proktor','siswa')", description: 'Hak akses pengguna (admin, guru, proktor)' },
      { name: 'kelas', type: 'TEXT', constraints: 'NOT NULL', description: 'Jabatan / Mata Pelajaran Ampuan / Ruang Lab Tugas' },
      { name: 'nomor_peserta', type: 'TEXT', constraints: 'NOT NULL UNIQUE', description: 'NIP atau Kode Otorisasi Petugas' },
      { name: 'jenis_kelamin', type: 'TEXT', constraints: "CHECK ('L','P')", description: 'Jenis kelamin (Laki-laki / Perempuan)' },
      { name: 'sekolah', type: 'TEXT', constraints: 'NOT NULL', description: 'Nama satuan pendidikan / instansi' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT NOW()', description: 'Waktu registrasi profil akun' },
      { name: 'updated_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT NOW()', description: 'Waktu pembaruan terakhir' },
    ],
  },
  {
    tableName: 'public.exam_sessions',
    menuName: 'Menu Data Nilai & Leger Sesi (Terhubung Tabel students)',
    description:
      'Menyimpan hasil nilai ujian (skor akhir, jumlah benar/salah/kosong), rekaman lembar jawaban siswa real-time, sisa waktu, serta log pindah tab yang berelasi langsung ke public.students.',
    columns: [
      { name: 'id', type: 'TEXT', constraints: 'PRIMARY KEY', description: 'ID sesi pengerjaan ujian / leger nilai' },
      { name: 'exam_id', type: 'TEXT', constraints: 'FK -> public.exams(id) CASCADE', description: 'Referensi paket ujian yang dikerjakan' },
      { name: 'student_id', type: 'TEXT', constraints: 'FK -> public.students(id) CASCADE', description: 'Referensi akun siswa peserta ujian pada tabel public.students' },
      { name: 'student_name', type: 'TEXT', constraints: 'NOT NULL', description: 'Snapshot nama lengkap siswa saat ujian' },
      { name: 'student_username', type: 'TEXT', constraints: 'NOT NULL', description: 'Snapshot NISN siswa peserta ujian' },
      { name: 'student_kelas', type: 'TEXT', constraints: 'NOT NULL', description: 'Snapshot kelas rombel siswa' },
      { name: 'student_nomor_peserta', type: 'TEXT', constraints: 'NOT NULL', description: 'Snapshot nomor peserta CBT' },
      { name: 'status', type: 'TEXT', constraints: "CHECK ('in_progress','completed','timed_out')", description: 'Status pengerjaan lembar jawaban' },
      { name: 'score', type: 'NUMERIC(5,2)', constraints: 'DEFAULT 0', description: 'Nilai akhir skala 0 - 100' },
      { name: 'earned_points', type: 'NUMERIC(6,2)', constraints: 'DEFAULT 0', description: 'Total bobot poin yang diperoleh siswa' },
      { name: 'max_points', type: 'NUMERIC(6,2)', constraints: 'DEFAULT 100', description: 'Total bobot poin maksimal paket soal' },
      { name: 'correct_count', type: 'INTEGER', constraints: 'DEFAULT 0', description: 'Jumlah butir soal dijawab benar' },
      { name: 'wrong_count', type: 'INTEGER', constraints: 'DEFAULT 0', description: 'Jumlah butir soal dijawab salah' },
      { name: 'unanswered_count', type: 'INTEGER', constraints: 'DEFAULT 0', description: 'Jumlah butir soal tidak dijawab / kosong' },
      { name: 'total_questions', type: 'INTEGER', constraints: 'DEFAULT 0', description: 'Total butir soal dalam paket ujian' },
      { name: 'answers', type: 'JSONB', constraints: "DEFAULT '{}'::jsonb", description: 'Peta jawaban siswa per ID soal (A/B/C/D/E)' },
      { name: 'doubt_flags', type: 'JSONB', constraints: "DEFAULT '{}'::jsonb", description: 'Penanda soal ragu-ragu selama sesi ujian' },
      { name: 'remaining_seconds', type: 'INTEGER', constraints: 'DEFAULT 0', description: 'Sisa waktu hitung mundur ujian (detik)' },
      { name: 'tab_switch_count', type: 'INTEGER', constraints: 'DEFAULT 0', description: 'Jumlah pelanggaran berpindah tab browser' },
      { name: 'started_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT NOW()', description: 'Waktu mulai mengerjakan ujian' },
      { name: 'submitted_at', type: 'TIMESTAMPTZ', constraints: 'NULLABLE', description: 'Waktu pengumpulan lembar jawaban' },
    ],
  },
  {
    tableName: 'public.v_rekap_nilai',
    menuName: 'View Rekapitulasi Nilai (Integrasi v_rekap_nilai ⇄ students)',
    description:
      'View leger rekapitulasi nilai yang mengintegrasikan langsung tabel public.exam_sessions dengan tabel public.students (ID Siswa, Nomor Peserta, NISN, Nama Lengkap, Kelas, Jenis Kelamin, Sekolah), public.exams, dan public.classes.',
    columns: [
      { name: 'session_id', type: 'TEXT', constraints: 'PK dari exam_sessions.id', description: 'ID unik sesi pengerjaan ujian' },
      { name: 'student_id', type: 'TEXT', constraints: 'JOIN -> public.students(id)', description: 'ID siswa terintegrasi dari tabel public.students' },
      { name: 'nomor_peserta', type: 'TEXT', constraints: 'COALESCE(students.nomor_peserta)', description: 'Nomor peserta ujian dari tabel public.students' },
      { name: 'nisn', type: 'TEXT', constraints: 'COALESCE(students.username)', description: 'NISN / Username siswa dari tabel public.students' },
      { name: 'nama_siswa', type: 'TEXT', constraints: 'COALESCE(students.name)', description: 'Nama lengkap siswa dari tabel public.students' },
      { name: 'nama_kelas', type: 'TEXT', constraints: 'COALESCE(students.kelas)', description: 'Kelas / Rombel siswa dari tabel public.students' },
      { name: 'jenis_kelamin', type: 'TEXT', constraints: 'students.jenis_kelamin', description: 'Jenis kelamin siswa (L/P) dari tabel public.students' },
      { name: 'sekolah', type: 'TEXT', constraints: 'students.sekolah', description: 'Nama satuan pendidikan dari tabel public.students' },
      { name: 'exam_id', type: 'TEXT', constraints: 'JOIN -> public.exams(id)', description: 'ID paket ujian' },
      { name: 'kode_ujian', type: 'TEXT', constraints: 'exams.code', description: 'Kode paket ujian' },
      { name: 'mata_pelajaran', type: 'TEXT', constraints: 'exams.subject', description: 'Nama mata pelajaran ujian' },
      { name: 'kkm', type: 'NUMERIC(5,2)', constraints: 'exams.passing_score', description: 'Ambang batas KKM ujian' },
      { name: 'nilai_akhir', type: 'NUMERIC(5,2)', constraints: 'exam_sessions.score', description: 'Skor nilai akhir ujian siswa (0-100)' },
      { name: 'predikat_kelulusan', type: 'TEXT', constraints: 'LULUS KKM / REMEDIAL', description: 'Status ketuntasan terhadap KKM' },
      { name: 'jumlah_benar', type: 'INTEGER', constraints: 'exam_sessions.correct_count', description: 'Jumlah jawaban benar' },
      { name: 'jumlah_salah', type: 'INTEGER', constraints: 'exam_sessions.wrong_count', description: 'Jumlah jawaban salah' },
      { name: 'jumlah_kosong', type: 'INTEGER', constraints: 'exam_sessions.unanswered_count', description: 'Jumlah soal tidak dijawab' },
    ],
  },
  {
    tableName: 'public.exams',
    menuName: 'Menu Paket & Jadwal Ujian (Mendukung Bank Soal Bersama Lintas Paket)',
    description:
      'Menyimpan jadwal ujian, mata pelajaran, target kelas, durasi ujian, ambang KKM, status rilis, 6-digit token proktor, serta referensi source_exam_id dan bank_soal_name agar beberapa paket & jadwal ujian dapat menggunakan satu Bank Soal yang sama.',
    columns: [
      { name: 'id', type: 'TEXT', constraints: 'PRIMARY KEY', description: 'ID unik paket ujian (contoh: exam-mtk-01)' },
      { name: 'code', type: 'TEXT', constraints: 'NOT NULL UNIQUE', description: 'Kode paket ujian (contoh: USP-MTK-2026)' },
      { name: 'title', type: 'TEXT', constraints: 'NOT NULL', description: 'Judul lengkap paket asesmen/ujian' },
      { name: 'subject', type: 'TEXT', constraints: 'NOT NULL', description: 'Nama mata pelajaran' },
      { name: 'kelas_target', type: 'TEXT', constraints: 'NOT NULL', description: 'Sasaran rombel ujian (Semua Kelas XII / spesifik)' },
      { name: 'exam_date', type: 'TEXT', constraints: 'NULLABLE', description: 'Tanggal pelaksanaan ujian (YYYY-MM-DD)' },
      { name: 'start_time', type: 'TEXT', constraints: 'NULLABLE', description: 'Jam mulai sesi ujian (HH:mm)' },
      { name: 'end_time', type: 'TEXT', constraints: 'NULLABLE', description: 'Jam berakhir sesi ujian (HH:mm)' },
      { name: 'duration_minutes', type: 'INTEGER', constraints: 'DEFAULT 45', description: 'Durasi pengerjaan ujian dalam menit' },
      { name: 'token', type: 'TEXT', constraints: 'NOT NULL', description: 'Token keamanan 6 karakter untuk memulai sesi' },
      { name: 'status', type: 'TEXT', constraints: "CHECK ('active','draft','closed')", description: 'Status ketersediaan paket ujian' },
      { name: 'passing_score', type: 'NUMERIC(5,2)', constraints: 'DEFAULT 75', description: 'Kriteria Ketuntasan Minimal (KKM)' },
      { name: 'show_explanation_after_submit', type: 'BOOLEAN', constraints: 'DEFAULT TRUE', description: 'Opsi tampilkan pembahasan setelah selesai' },
      { name: 'min_half_duration_submit', type: 'BOOLEAN', constraints: 'DEFAULT FALSE', description: 'Aturan batas minimal 1/2 durasi pengerjaan wajib' },
      { name: 'allow_multiple_attempts', type: 'BOOLEAN', constraints: 'DEFAULT FALSE', description: 'Izinkan siswa mengerjakan paket ujian beberapa kali (multi-attempt)' },
      { name: 'max_attempts', type: 'INTEGER', constraints: 'DEFAULT 0', description: 'Batas maksimal pengerjaan per siswa (0 = tidak terbatas, >=1 = batas manual)' },
      { name: 'instructions', type: 'JSONB', constraints: "DEFAULT '[]'::jsonb", description: 'Daftar tata tertib dan petunjuk pengerjaan' },
      { name: 'source_exam_id', type: 'TEXT', constraints: 'NULLABLE (ID Paket Sumber / __TOPIC__)', description: 'ID paket ujian sumber apabila menggunakan kembali Bank Soal sebelumnya lintas jadwal' },
      { name: 'bank_soal_name', type: 'TEXT', constraints: 'NULLABLE', description: 'Nama Kelompok Bank Soal / Topik yang digunakan bersama oleh paket & jadwal ujian ini' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT NOW()', description: 'Waktu pembuatan paket ujian' },
    ],
  },
  {
    tableName: 'public.questions',
    menuName: 'Menu Bank Soal, Rich Text & Foto Soal (Reusable Lintas Paket & Jadwal)',
    description:
      'Menyimpan butir soal pilihan ganda (A-E) & esai, wacana/stimulus Rich Text HTML, URL & path dokumen foto dari bucket Supabase (app-file), kunci jawaban, dan pembahasan. Kolom exam_id bersifat opsional (ON DELETE SET NULL) sehingga Bank Soal tetap utuh dan dapat dipakai oleh banyak paket/jadwal ujian.',
    columns: [
      { name: 'id', type: 'TEXT', constraints: 'PRIMARY KEY', description: 'ID unik butir soal (contoh: q-mtk-1)' },
      { name: 'exam_id', type: 'TEXT', constraints: 'FK -> public.exams(id) ON DELETE SET NULL', description: 'Referensi paket ujian asal (opsional, tidak terhapus saat jadwal dihapus)' },
      { name: 'number', type: 'INTEGER', constraints: 'NOT NULL', description: 'Nomor urut soal dalam bank soal' },
      { name: 'question_type', type: 'TEXT', constraints: "CHECK ('pilihan_ganda','esai') DEFAULT 'pilihan_ganda'", description: 'Tipe butir soal (Pilihan Ganda / Esai)' },
      { name: 'topic', type: 'TEXT', constraints: 'NOT NULL', description: 'Nama Kelompok Bank Soal / Topik (dapat digunakan lintas paket & jadwal ujian)' },
      { name: 'stimulus', type: 'TEXT', constraints: 'NULLABLE', description: 'Teks wacana pengantar (mendukung Rich Text HTML)' },
      { name: 'question_text', type: 'TEXT', constraints: 'NOT NULL', description: 'Pertanyaan pokok butir soal (mendukung Rich Text HTML)' },
      { name: 'image_url', type: 'TEXT', constraints: 'NULLABLE', description: 'URL dokumen foto soal dari bucket Supabase Storage' },
      { name: 'storage_path', type: 'TEXT', constraints: 'NULLABLE', description: 'Path folder otomatis: app-file/paket-<kode>/bank-soal-<topik>/<file>' },
      { name: 'options', type: 'JSONB', constraints: "DEFAULT '[]'::jsonb", description: 'Array JSON opsi jawaban A, B, C, D, E' },
      { name: 'correct_option', type: 'TEXT', constraints: "CHECK ('A','B','C','D','E')", description: 'Huruf kunci jawaban benar' },
      { name: 'essay_answer_key', type: 'TEXT', constraints: 'NULLABLE', description: 'Kunci jawaban / kata kunci penilaian soal esai' },
      { name: 'points', type: 'NUMERIC(6,2)', constraints: 'DEFAULT 10', description: 'Bobot poin butir soal' },
      { name: 'explanation', type: 'TEXT', constraints: 'NOT NULL', description: 'Uraian pembahasan penyelesaian soal (Rich Text HTML)' },
    ],
  },
  {
    tableName: 'storage.objects (app-file / app-files)',
    menuName: 'Bucket Dokumen Foto Bank Soal',
    description:
      "Bucket penyimpanan foto & dokumen soal ('app-file' dan 'app-files') dengan pembuatan folder otomatis berdasarkan Paket Ujian dan Bank Soal: paket-<kode_ujian>/bank-soal-<topik>/<nama_file>.",
    columns: [
      { name: 'bucket_id', type: 'TEXT', constraints: "IN ('app-file', 'app-files')", description: 'Identitas bucket penyimpanan dokumen & foto soal' },
      { name: 'name', type: 'TEXT', constraints: 'paket-<kode>/bank-soal-<topik>/*', description: 'Path otomatis berdasarkan Paket Ujian dan Bank Soal (atau diawali auth.uid())' },
      { name: 'owner_id', type: 'TEXT', constraints: 'auth.uid() NULLABLE', description: 'Pemilik objek berkas pada Supabase Storage' },
    ],
  },
];

export const REKAP_NILAI_MIGRATION_SQL = `
-- Bersihkan data role siswa yatim yang salah masuk ke tabel manajemen user (public.users)
DELETE FROM public.users WHERE role = 'siswa';

-- Bersihkan sesi ujian yatim di exam_sessions apabila siswanya telah dihapus dari public.students
DELETE FROM public.exam_sessions es
WHERE NOT EXISTS (
  SELECT 1 FROM public.students st
  WHERE st.id = es.student_id
     OR (es.student_username <> '' AND LOWER(st.username) = LOWER(es.student_username))
     OR (es.student_nomor_peserta <> '' AND LOWER(st.nomor_peserta) = LOWER(es.student_nomor_peserta))
);

UPDATE public.exam_sessions es
SET student_id = st.id,
    student_name = st.name,
    student_username = st.username,
    student_kelas = st.kelas,
    student_nomor_peserta = st.nomor_peserta
FROM public.students st
WHERE es.student_id <> st.id
  AND (
    (es.student_username <> '' AND LOWER(es.student_username) = LOWER(st.username))
    OR (es.student_nomor_peserta <> '' AND LOWER(es.student_nomor_peserta) = LOWER(st.nomor_peserta))
  );

ALTER TABLE public.exam_sessions DROP CONSTRAINT IF EXISTS exam_sessions_student_id_fkey;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'exam_sessions_student_id_students_fkey'
  ) THEN
    ALTER TABLE public.exam_sessions
      ADD CONSTRAINT exam_sessions_student_id_students_fkey
      FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE NOT VALID;
    ALTER TABLE public.exam_sessions VALIDATE CONSTRAINT exam_sessions_student_id_students_fkey;
  END IF;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

DROP VIEW IF EXISTS public.v_rekap_nilai CASCADE;
CREATE OR REPLACE VIEW public.v_rekap_nilai AS
SELECT
  s.id AS session_id,
  s.exam_id,
  e.code AS kode_ujian,
  e.title AS judul_ujian,
  e.subject AS mata_pelajaran,
  COALESCE(e.passing_score, 75) AS kkm,
  COALESCE(st.id, s.student_id) AS student_id,
  COALESCE(st.nomor_peserta, s.student_nomor_peserta) AS nomor_peserta,
  COALESCE(st.username, s.student_username) AS nisn,
  COALESCE(st.name, s.student_name) AS nama_siswa,
  COALESCE(st.kelas, s.student_kelas) AS nama_kelas,
  COALESCE(st.jenis_kelamin, 'L') AS jenis_kelamin,
  COALESCE(st.sekolah, 'SMA Negeri 1 Nusantara Jakarta') AS sekolah,
  c.tingkat,
  c.jurusan,
  c.wali_kelas,
  c.ruang_ujian,
  s.status AS status_sesi,
  s.score AS nilai_akhir,
  s.earned_points AS poin_diperoleh,
  s.max_points AS poin_maksimal,
  CASE
    WHEN s.status = 'in_progress' THEN 'SEDANG MENGERJAKAN'
    WHEN s.score >= COALESCE(e.passing_score, 75) THEN 'LULUS KKM'
    ELSE 'REMEDIAL'
  END AS predikat_kelulusan,
  s.correct_count AS jumlah_benar,
  s.wrong_count AS jumlah_salah,
  s.unanswered_count AS jumlah_kosong,
  s.total_questions AS total_soal,
  s.tab_switch_count AS pelanggaran_tab,
  s.started_at AS waktu_mulai,
  s.submitted_at AS waktu_selesai
FROM public.exam_sessions s
INNER JOIN public.students st
  ON s.student_id = st.id
  OR (s.student_username <> '' AND LOWER(s.student_username) = LOWER(st.username))
  OR (s.student_nomor_peserta <> '' AND LOWER(s.student_nomor_peserta) = LOWER(st.nomor_peserta))
LEFT JOIN public.exams e ON s.exam_id = e.id
LEFT JOIN public.classes c ON COALESCE(st.kelas, s.student_kelas) = c.nama_kelas;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.v_rekap_nilai TO anon, authenticated, service_role;
`;

export const SUPABASE_SCHEMA_SQL = `-- ============================================================================
-- NUSANTARA CBT - SUPABASE POSTGRESQL SCHEMA MIGRATION (AUTO-PROVISIONING)
-- Jalankan skrip ini pada menu SQL Editor di Dashboard Supabase Anda
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Fungsi Helper RPC agar aplikasi dapat membuat/memperbarui tabel secara otomatis:
-- PERINGATAN KEAMANAN: Fungsi ini SECURITY DEFINER, batasi hak eksekusi hanya untuk peran terpercaya.
CREATE OR REPLACE FUNCTION public.exec_sql(sql text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  EXECUTE sql;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.exec_sql(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.exec_sql(text) TO authenticated, service_role;

-- 0. TABEL PENGATURAN APLIKASI & SEKOLAH (public.app_settings)
CREATE TABLE IF NOT EXISTS public.app_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  app_name TEXT NOT NULL DEFAULT 'NusantaraCBT',
  app_subtitle TEXT NOT NULL DEFAULT 'Sistem Evaluasi & Ujian Berbasis Komputer Nasional',
  school_name TEXT NOT NULL DEFAULT 'SMA Negeri 1 Nusantara Jakarta',
  npsn TEXT NOT NULL DEFAULT '20100101',
  school_address TEXT NOT NULL DEFAULT 'Jl. Pendidikan Nasional No. 10, Menteng, Jakarta Pusat',
  academic_year TEXT NOT NULL DEFAULT '2026/2027',
  semester TEXT NOT NULL CHECK (semester IN ('Ganjil', 'Genap')) DEFAULT 'Genap',
  principal_name TEXT NOT NULL DEFAULT 'Dr. H. Surya Dharma, M.Pd.',
  principal_nip TEXT NOT NULL DEFAULT '19720514 199802 1 001',
  exam_card_title TEXT NOT NULL DEFAULT 'KARTU PESERTA PENILAIAN AKHIR TAHUN (CBT)',
  student_no_prefix TEXT NOT NULL DEFAULT '26-01-0104-',
  default_kkm NUMERIC(5,2) NOT NULL DEFAULT 75,
  city_signature TEXT NOT NULL DEFAULT 'Jakarta',
  enable_alert_student_enter BOOLEAN NOT NULL DEFAULT TRUE,
  enable_alert_student_completed BOOLEAN NOT NULL DEFAULT TRUE,
  enable_alert_student_tab_switch BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS enable_alert_student_enter BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS enable_alert_student_completed BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS enable_alert_student_tab_switch BOOLEAN NOT NULL DEFAULT TRUE;

DROP TRIGGER IF EXISTS trg_app_settings_updated_at ON public.app_settings;
CREATE TRIGGER trg_app_settings_updated_at
BEFORE UPDATE ON public.app_settings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 1. TABEL DATA KELAS (public.classes)
CREATE TABLE IF NOT EXISTS public.classes (
  id TEXT PRIMARY KEY,
  kode_kelas TEXT NOT NULL UNIQUE,
  nama_kelas TEXT NOT NULL UNIQUE,
  tingkat TEXT NOT NULL CHECK (tingkat IN ('X', 'XI', 'XII')),
  jurusan TEXT NOT NULL CHECK (jurusan IN ('MIPA', 'IPS', 'Bahasa', 'Umum')),
  wali_kelas TEXT NOT NULL,
  ruang_ujian TEXT NOT NULL,
  kapasitas INTEGER NOT NULL DEFAULT 36,
  tahun_ajaran TEXT NOT NULL DEFAULT '2026/2027',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_classes_tingkat_jurusan ON public.classes (tingkat, jurusan);
CREATE INDEX IF NOT EXISTS idx_classes_nama_kelas ON public.classes (nama_kelas);

DROP TRIGGER IF EXISTS trg_classes_updated_at ON public.classes;
CREATE TRIGGER trg_classes_updated_at
BEFORE UPDATE ON public.classes
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2A. TABEL MANAJEMEN USER: ADMIN, GURU, PROKTOR (public.users - HANYA UNTUK STAFF APARATUR, ROLE SISWA DIHARAMKAN)
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'guru', 'proktor')) DEFAULT 'proktor',
  kelas TEXT NOT NULL,
  nomor_peserta TEXT NOT NULL UNIQUE,
  jenis_kelamin TEXT NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
  sekolah TEXT NOT NULL DEFAULT 'SMA Negeri 1 Nusantara Jakarta',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.users ALTER COLUMN password DROP DEFAULT;
-- Bersihkan data role siswa yatim yang salah masuk ke tabel public.users
DELETE FROM public.users WHERE role = 'siswa';
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE public.users ADD CONSTRAINT users_role_check CHECK (role IN ('admin', 'guru', 'proktor'));

CREATE INDEX IF NOT EXISTS idx_users_role ON public.users (role);
CREATE INDEX IF NOT EXISTS idx_users_kelas ON public.users (kelas);
CREATE INDEX IF NOT EXISTS idx_users_username ON public.users (username);

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON public.users
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2B. TABEL DATA SISWA (public.students - STRUKTUR MIRIP public.users + KOLOM PASSWORD)
CREATE TABLE IF NOT EXISTS public.students (
  id TEXT PRIMARY KEY,
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('siswa')) DEFAULT 'siswa',
  kelas TEXT NOT NULL,
  nomor_peserta TEXT NOT NULL UNIQUE,
  jenis_kelamin TEXT NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
  sekolah TEXT NOT NULL DEFAULT 'SMA Negeri 1 Nusantara Jakarta',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.students ADD COLUMN IF NOT EXISTS auth_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.students ALTER COLUMN password DROP DEFAULT;

CREATE INDEX IF NOT EXISTS idx_students_kelas ON public.students (kelas);
CREATE INDEX IF NOT EXISTS idx_students_username ON public.students (username);

DROP TRIGGER IF EXISTS trg_students_updated_at ON public.students;
CREATE TRIGGER trg_students_updated_at
BEFORE UPDATE ON public.students
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. TABEL PAKET & JADWAL UJIAN (public.exams)
CREATE TABLE IF NOT EXISTS public.exams (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  kelas_target TEXT NOT NULL,
  exam_date TEXT,
  start_time TEXT,
  end_time TEXT,
  duration_minutes INTEGER NOT NULL DEFAULT 45,
  token TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'draft', 'closed')) DEFAULT 'active',
  passing_score NUMERIC(5,2) NOT NULL DEFAULT 75,
  show_explanation_after_submit BOOLEAN NOT NULL DEFAULT TRUE,
  min_half_duration_submit BOOLEAN NOT NULL DEFAULT FALSE,
  allow_multiple_attempts BOOLEAN NOT NULL DEFAULT FALSE,
  max_attempts INTEGER NOT NULL DEFAULT 0,
  instructions JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_exam_id TEXT,
  bank_soal_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.exams ADD COLUMN IF NOT EXISTS exam_date TEXT;
ALTER TABLE public.exams ADD COLUMN IF NOT EXISTS start_time TEXT;
ALTER TABLE public.exams ADD COLUMN IF NOT EXISTS end_time TEXT;
ALTER TABLE public.exams ADD COLUMN IF NOT EXISTS min_half_duration_submit BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.exams ADD COLUMN IF NOT EXISTS allow_multiple_attempts BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.exams ADD COLUMN IF NOT EXISTS max_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.exams ADD COLUMN IF NOT EXISTS source_exam_id TEXT;
ALTER TABLE public.exams ADD COLUMN IF NOT EXISTS bank_soal_name TEXT;

CREATE INDEX IF NOT EXISTS idx_exams_status ON public.exams (status);
CREATE INDEX IF NOT EXISTS idx_exams_kelas_target ON public.exams (kelas_target);
CREATE INDEX IF NOT EXISTS idx_exams_source_exam_id ON public.exams (source_exam_id);

DROP TRIGGER IF EXISTS trg_exams_updated_at ON public.exams;
CREATE TRIGGER trg_exams_updated_at
BEFORE UPDATE ON public.exams
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. TABEL BANK SOAL & KUNCI JAWABAN (public.questions - REUSABLE LINTAS PAKET & JADWAL UJIAN)
CREATE TABLE IF NOT EXISTS public.questions (
  id TEXT PRIMARY KEY,
  exam_id TEXT REFERENCES public.exams(id) ON DELETE SET NULL,
  number INTEGER NOT NULL,
  question_type TEXT NOT NULL CHECK (question_type IN ('pilihan_ganda', 'esai')) DEFAULT 'pilihan_ganda',
  topic TEXT NOT NULL,
  stimulus TEXT,
  question_text TEXT NOT NULL,
  image_url TEXT,
  storage_path TEXT,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_option TEXT NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D', 'E')) DEFAULT 'A',
  essay_answer_key TEXT,
  points NUMERIC(6,2) NOT NULL DEFAULT 10,
  explanation TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS question_type TEXT NOT NULL DEFAULT 'pilihan_ganda';
ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS essay_answer_key TEXT;
ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS storage_path TEXT;
ALTER TABLE public.questions ALTER COLUMN exam_id DROP NOT NULL;

-- Pastikan saat satu paket/jadwal ujian dihapus, bank soal tidak ikut terhapus (ON DELETE SET NULL)
ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS questions_exam_id_fkey;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'questions_exam_id_set_null_fkey'
  ) THEN
    ALTER TABLE public.questions
      ADD CONSTRAINT questions_exam_id_set_null_fkey
      FOREIGN KEY (exam_id) REFERENCES public.exams(id) ON DELETE SET NULL NOT VALID;
    ALTER TABLE public.questions VALIDATE CONSTRAINT questions_exam_id_set_null_fkey;
  END IF;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_questions_exam_id_number ON public.questions (exam_id, number);
CREATE INDEX IF NOT EXISTS idx_questions_topic ON public.questions (topic);

DROP TRIGGER IF EXISTS trg_questions_updated_at ON public.questions;
CREATE TRIGGER trg_questions_updated_at
BEFORE UPDATE ON public.questions
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. TABEL DATA NILAI & SESI UJIAN SISWA TERINTEGRASI TABEL STUDENTS (public.exam_sessions)
CREATE TABLE IF NOT EXISTS public.exam_sessions (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL REFERENCES public.exams(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  student_username TEXT NOT NULL,
  student_kelas TEXT NOT NULL,
  student_nomor_peserta TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  status TEXT NOT NULL CHECK (status IN ('in_progress', 'completed', 'timed_out')) DEFAULT 'in_progress',
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  doubt_flags JSONB NOT NULL DEFAULT '{}'::jsonb,
  remaining_seconds INTEGER NOT NULL DEFAULT 0,
  tab_switch_count INTEGER NOT NULL DEFAULT 0,
  score NUMERIC(5,2) NOT NULL DEFAULT 0,
  earned_points NUMERIC(6,2) NOT NULL DEFAULT 0,
  max_points NUMERIC(6,2) NOT NULL DEFAULT 100,
  correct_count INTEGER NOT NULL DEFAULT 0,
  wrong_count INTEGER NOT NULL DEFAULT 0,
  unanswered_count INTEGER NOT NULL DEFAULT 0,
  total_questions INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Bersihkan sesi ujian yatim pada exam_sessions yang siswanya sudah dihapus dari public.students
DELETE FROM public.exam_sessions es
WHERE NOT EXISTS (
  SELECT 1 FROM public.students st
  WHERE st.id = es.student_id
     OR (es.student_username <> '' AND LOWER(st.username) = LOWER(es.student_username))
     OR (es.student_nomor_peserta <> '' AND LOWER(st.nomor_peserta) = LOWER(es.student_nomor_peserta))
);

-- Sinkronkan student_id pada exam_sessions agar merujuk langsung ke id pada public.students
UPDATE public.exam_sessions es
SET student_id = st.id,
    student_name = st.name,
    student_username = st.username,
    student_kelas = st.kelas,
    student_nomor_peserta = st.nomor_peserta
FROM public.students st
WHERE es.student_id <> st.id
  AND (
    (es.student_username <> '' AND LOWER(es.student_username) = LOWER(st.username))
    OR (es.student_nomor_peserta <> '' AND LOWER(es.student_nomor_peserta) = LOWER(st.nomor_peserta))
  );

-- Hapus constraint FK lama yang mengarah ke public.users(id) dan hubungkan ke public.students(id)
ALTER TABLE public.exam_sessions DROP CONSTRAINT IF EXISTS exam_sessions_student_id_fkey;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'exam_sessions_student_id_students_fkey'
  ) THEN
    ALTER TABLE public.exam_sessions
      ADD CONSTRAINT exam_sessions_student_id_students_fkey
      FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE NOT VALID;
    ALTER TABLE public.exam_sessions VALIDATE CONSTRAINT exam_sessions_student_id_students_fkey;
  END IF;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_exam_sessions_exam_id ON public.exam_sessions (exam_id);
CREATE INDEX IF NOT EXISTS idx_exam_sessions_student_id ON public.exam_sessions (student_id);
CREATE INDEX IF NOT EXISTS idx_exam_sessions_student_kelas ON public.exam_sessions (student_kelas);
CREATE INDEX IF NOT EXISTS idx_exam_sessions_status ON public.exam_sessions (status);

DROP TRIGGER IF EXISTS trg_exam_sessions_updated_at ON public.exam_sessions;
CREATE TRIGGER trg_exam_sessions_updated_at
BEFORE UPDATE ON public.exam_sessions
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. VIEW REKAPITULASI LEGER NILAI TERINTEGRASI TABEL STUDENTS (public.v_rekap_nilai)
DROP VIEW IF EXISTS public.v_rekap_nilai CASCADE;
CREATE OR REPLACE VIEW public.v_rekap_nilai AS
SELECT
  s.id AS session_id,
  s.exam_id,
  e.code AS kode_ujian,
  e.title AS judul_ujian,
  e.subject AS mata_pelajaran,
  COALESCE(e.passing_score, 75) AS kkm,
  COALESCE(st.id, s.student_id) AS student_id,
  COALESCE(st.nomor_peserta, s.student_nomor_peserta) AS nomor_peserta,
  COALESCE(st.username, s.student_username) AS nisn,
  COALESCE(st.name, s.student_name) AS nama_siswa,
  COALESCE(st.kelas, s.student_kelas) AS nama_kelas,
  COALESCE(st.jenis_kelamin, 'L') AS jenis_kelamin,
  COALESCE(st.sekolah, 'SMA Negeri 1 Nusantara Jakarta') AS sekolah,
  c.tingkat,
  c.jurusan,
  c.wali_kelas,
  c.ruang_ujian,
  s.status AS status_sesi,
  s.score AS nilai_akhir,
  s.earned_points AS poin_diperoleh,
  s.max_points AS poin_maksimal,
  CASE
    WHEN s.status = 'in_progress' THEN 'SEDANG MENGERJAKAN'
    WHEN s.score >= COALESCE(e.passing_score, 75) THEN 'LULUS KKM'
    ELSE 'REMEDIAL'
  END AS predikat_kelulusan,
  s.correct_count AS jumlah_benar,
  s.wrong_count AS jumlah_salah,
  s.unanswered_count AS jumlah_kosong,
  s.total_questions AS total_soal,
  s.tab_switch_count AS pelanggaran_tab,
  s.started_at AS waktu_mulai,
  s.submitted_at AS waktu_selesai
FROM public.exam_sessions s
INNER JOIN public.students st
  ON s.student_id = st.id
  OR (s.student_username <> '' AND LOWER(s.student_username) = LOWER(st.username))
  OR (s.student_nomor_peserta <> '' AND LOWER(s.student_nomor_peserta) = LOWER(st.nomor_peserta))
LEFT JOIN public.exams e ON s.exam_id = e.id
LEFT JOIN public.classes c ON COALESCE(st.kelas, s.student_kelas) = c.nama_kelas;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
-- Batasi hak akses anon untuk meminimalisir celah keamanan (hanya SELECT pada data umum, INSERT pada sesi)
GRANT SELECT ON public.app_settings, public.classes, public.exams, public.questions, public.students, public.users TO anon;
GRANT INSERT, SELECT, UPDATE ON public.exam_sessions TO anon;
GRANT SELECT ON public.v_rekap_nilai TO anon;

-- Hak akses penuh untuk authenticated & service_role
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated, service_role;

-- 7. ROW LEVEL SECURITY (RLS) & POLICIES
-- Pastikan RLS diaktifkan untuk semua tabel sensitif
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_sessions ENABLE ROW LEVEL SECURITY;

-- Gunakan kebijakan yang lebih aman daripada "Allow public full access"
DROP POLICY IF EXISTS "Public view app_settings" ON public.app_settings;
CREATE POLICY "Public view app_settings" ON public.app_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public view classes" ON public.classes;
CREATE POLICY "Public view classes" ON public.classes FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public view exams" ON public.exams;
CREATE POLICY "Public view exams" ON public.exams FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public view questions" ON public.questions;
CREATE POLICY "Public view questions" ON public.questions FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public view sessions" ON public.exam_sessions;
CREATE POLICY "Public view sessions" ON public.exam_sessions FOR SELECT USING (true);
DROP POLICY IF EXISTS "Student insert session" ON public.exam_sessions;
CREATE POLICY "Student insert session" ON public.exam_sessions FOR INSERT WITH CHECK (true);

-- Untuk tabel users/students (kredensial), batasi akses SELECT lebih ketat (misal hanya admin/staf atau baris milik sendiri)
-- Namun karena login dilakukan via client-side find(), kita tetap butuh SELECT dasar.
-- Untuk keamanan ekstra, gunakan Supabase Auth secara penuh di masa depan.
DROP POLICY IF EXISTS "Allow public read-only on users" ON public.users;
CREATE POLICY "Allow public read-only on users" ON public.users FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow public read-only on students" ON public.students;
CREATE POLICY "Allow public read-only on students" ON public.students FOR SELECT USING (true);

-- Izinkan service_role melakukan segalanya (untuk auto-provisioning via admin portal)
DROP POLICY IF EXISTS "Service role bypass" ON public.users;
CREATE POLICY "Service role bypass" ON public.users FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 8. SUPABASE STORAGE BUCKET ('app-file' & 'app-files') & POLICIES
-- Struktur otomatis folder Bank Soal:
--   paket-<kode_paket_ujian>/bank-soal-<nama_bank_soal>/<nama_file_foto>
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('app-file', 'app-file', true),
  ('app-files', 'app-files', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Allow storage access on app-file" ON storage.objects;
CREATE POLICY "Allow storage access on app-file"
  ON storage.objects FOR ALL
  USING (bucket_id IN ('app-file', 'app-files'))
  WITH CHECK (bucket_id IN ('app-file', 'app-files'));

DROP POLICY IF EXISTS "Users can view own files" ON storage.objects;
create policy "Users can view own files"
on storage.objects for select
to authenticated
using (
  bucket_id = 'app-files'
  and name like (auth.uid()::text || '/%')
);

DROP POLICY IF EXISTS "Users can upload to own folder" ON storage.objects;
create policy "Users can upload to own folder"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'app-files'
  and name like (auth.uid()::text || '/%')
);

DROP POLICY IF EXISTS "Users can update own files" ON storage.objects;
create policy "Users can update own files"
on storage.objects for update
to authenticated
using (
  bucket_id = 'app-files'
  and name like (auth.uid()::text || '/%')
);

DROP POLICY IF EXISTS "Users can delete own files" ON storage.objects;
create policy "Users can delete own files"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'app-files'
  and name like (auth.uid()::text || '/%')
);

-- 9. PUBLIKASI SUPABASE REALTIME (MENGAKTIFKAN KONEKSI REALTIME KE SEMUA TABEL)
DO $$
BEGIN
  -- Set REPLICA IDENTITY FULL agar payload event UPDATE dan DELETE menyertakan data baris lengkap
  ALTER TABLE public.app_settings REPLICA IDENTITY FULL;
  ALTER TABLE public.classes REPLICA IDENTITY FULL;
  ALTER TABLE public.users REPLICA IDENTITY FULL;
  ALTER TABLE public.students REPLICA IDENTITY FULL;
  ALTER TABLE public.exams REPLICA IDENTITY FULL;
  ALTER TABLE public.questions REPLICA IDENTITY FULL;
  ALTER TABLE public.exam_sessions REPLICA IDENTITY FULL;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE 
        public.app_settings, 
        public.classes, 
        public.users, 
        public.students, 
        public.exams, 
        public.questions, 
        public.exam_sessions;
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  END IF;
END $$;`;
