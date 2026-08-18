const API = window.API_URL || "";

// ═══════════════════════════════════════════════════════════
// ISMT COURSES & MODULES (from ismt.edu.np)
// ═══════════════════════════════════════════════════════════

const ISMT_COURSES = {
    "BSc IT": {
        name: "BSc (Hons) Computer Systems Engineering — IT",
        modules: {
            "Semester 1": ["Software Engineering", "Computer Systems, Architectures and Networks", "Introduction to Programming"],
            "Semester 2": ["Emerging Technologies", "Specialist Project", "Full Stack Development"],
            "Semester 3": ["Agile Development and DevOps", "Database Systems", "Advanced Programming"],
            "Semester 4": ["Cyber Security", "Enterprise Project", "Secure Networks"],
            "Semester 5": ["Research", "Product Development", "Advanced Cybersecurity"],
            "Semester 6": ["Android Mobile Development", "Advanced Data Technologies", "Artificial Intelligence"]
        }
    },
    "BBA": {
        name: "BA (Hons) Business and Management — BBA",
        modules: {
            "Semester 1": ["Business Organizations and Society", "Business Management Skills Development"],
            "Semester 2": ["Understanding Markets and Marketing", "Fundamentals of Financial Decision Making"],
            "Semester 3": ["Managing Self and Others", "Delivering Projects for Organizational Success"],
            "Semester 4": ["Integrated Marketing Practice", "Corporate Finance and Portfolio Valuation"],
            "Semester 5": ["Strategic Leadership and Collaboration", "Managing Business Continuity and Resilience"],
            "Semester 6": ["Leading and Implementing Organizational Change", "Business Consultancy Project"]
        }
    },
    "BHM": {
        name: "BSc (Hons) International Tourism & Hospitality — BHM",
        modules: {
            "Semester 1": ["Fundamentals of Tourism, Leisure and Hospitality", "Tourism and Heritage Management", "Study Skills for the Service Sector"],
            "Semester 2": ["Impacts of Festivals and Events", "Global Tourism", "Marketing and Business for the Service Sector"],
            "Semester 3": ["Tourism Fieldwork 2", "Cultural Tourism Festivals and Events", "Consultancy for the Visitor Economy"],
            "Semester 4": ["MICE: Meetings, Incentives, Conferences and Exhibitions", "Branding for the Service Sector", "Current Issues in Tourism and Hospitality"],
            "Semester 5": ["Service Quality", "Gastronomy", "Urban Tourism"],
            "Semester 6": ["Strategic Planning for Tourism and Leisure", "International Hospitality Management", "Leadership and Management for the Service Sector"]
        }
    },
    "BSc Cyber Security": {
        name: "BSc (Hons) Cyber Security & Digital Forensics",
        modules: {
            "Semester 1": ["Introduction to Cyber Security", "Networking Fundamentals", "Programming for Security"],
            "Semester 2": ["Operating Systems Security", "Cryptography", "Digital Forensics Fundamentals"],
            "Semester 3": ["Network Security", "Ethical Hacking", "Incident Response"],
            "Semester 4": ["Malware Analysis", "Security Operations", "Cloud Security"],
            "Semester 5": ["Advanced Digital Forensics", "Penetration Testing", "Security Governance"],
            "Semester 6": ["Cyber Security Research Project", "Threat Intelligence", "Security Consulting"]
        }
    },
    "BSc Computer Science": {
        name: "BSc (Hons) Computer Science",
        modules: {
            "Semester 1": ["Computer Science Fundamentals", "Mathematics for Computing", "Programming 1"],
            "Semester 2": ["Data Structures and Algorithms", "Computer Architecture", "Programming 2"],
            "Semester 3": ["Software Engineering", "Database Systems", "Web Development"],
            "Semester 4": ["Artificial Intelligence", "Operating Systems", "Computer Networks"],
            "Semester 5": ["Machine Learning", "Cloud Computing", "Mobile App Development"],
            "Semester 6": ["Computer Science Project", "DevOps and CI/CD", "Emerging Technologies"]
        }
    },
    "MBA": {
        name: "Master of Business Administration — MBA",
        modules: {
            "Semester 1": ["Strategic Management", "Financial Management", "Marketing Management"],
            "Semester 2": ["Human Resource Management", "Operations Management", "Business Research Methods"],
            "Semester 3": ["Leadership and Change Management", "International Business", "Elective 1"],
            "Semester 4": ["Business Consultancy Project", "Elective 2", "Elective 3"]
        }
    },
    "MSc Computing": {
        name: "MSc Computing",
        modules: {
            "Semester 1": ["Advanced Programming", "Database Design and Implementation", "Network Security"],
            "Semester 2": ["Cloud Computing", "Machine Learning", "Software Engineering Management"],
            "Semester 3": ["Research Methods", "Emerging Technologies in Computing", "Elective Module"],
            "Semester 4": ["MSc Project and Dissertation"]
        }
    }
};

// ─── Auth Check ───
const currentUser = JSON.parse(sessionStorage.getItem("user") || "null");
if (!currentUser || currentUser.role !== "admin") {
    window.location.href = "login.html";
}

// ─── DOM refs ───
const studentTableBody  = document.getElementById("studentTableBody");
const resultsTableBody  = document.getElementById("resultsTableBody");
const totalCount        = document.getElementById("totalCount");
const totalResults      = document.getElementById("totalResults");
const avgMarks          = document.getElementById("avgMarks");
const totalCourses      = document.getElementById("totalCourses");
const resultsSection    = document.getElementById("resultsSection");
const resultsTitle      = document.getElementById("resultsTitle");

const studentModal      = document.getElementById("studentModal");
const studentForm       = document.getElementById("studentForm");
const studentModalTitle = document.getElementById("studentModalTitle");
const studentModalSub   = document.getElementById("studentModalSub");
const studentFormMsg    = document.getElementById("formMessage");
const editStudentId     = document.getElementById("editStudentId");
const submitBtn         = document.getElementById("submitBtn");

const resultModal       = document.getElementById("resultModal");
const resultForm        = document.getElementById("resultForm");
const resultModalTitle  = document.getElementById("resultModalTitle");
const resultModalSub    = document.getElementById("resultModalSub");
const resultFormMsg     = document.getElementById("resultFormMessage");
const editResultId      = document.getElementById("editResultId");
const resultStudentId   = document.getElementById("resultStudentId");
const resultStudentName = document.getElementById("resultStudentName");
const resultSubmitBtn   = document.getElementById("resultSubmitBtn");

let activeStudentId = null;

// ─── Init ───
document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("adminName").textContent = currentUser ? currentUser.name : "Admin";
    fetchStudents();
    animateCounters();
});

// ─── Logout ───
document.getElementById("logoutBtn").addEventListener("click", (e) => {
    e.preventDefault();
    sessionStorage.removeItem("user");
    window.location.href = "home.html";
});

// ─── Counter animation ───
function animateCounters() {
    document.querySelectorAll(".stat-number").forEach(el => {
        el.style.animation = "none";
        el.offsetHeight;
        el.style.animation = "countUp 0.5s ease both";
    });
}

// ─── Modal controls ───
document.getElementById("addStudentBtn").addEventListener("click", () => openStudentModal());
document.getElementById("refreshBtn").addEventListener("click", () => { fetchStudents(); animateCounters(); });
document.getElementById("closeStudentModal").addEventListener("click", () => studentModal.classList.remove("active"));
document.getElementById("closeResultModal").addEventListener("click", () => resultModal.classList.remove("active"));
document.getElementById("addResultBtn").addEventListener("click", () => openResultModal(activeStudentId));
document.getElementById("closeResultsBtn").addEventListener("click", closeResults);

studentModal.addEventListener("click", (e) => { if (e.target === studentModal) studentModal.classList.remove("active"); });
resultModal.addEventListener("click", (e) => { if (e.target === resultModal) resultModal.classList.remove("active"); });

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        studentModal.classList.remove("active");
        resultModal.classList.remove("active");
    }
});

// ─── Module dropdown updater ───
function updateModuleOptions() {
    const courseSelect = document.getElementById("resultCourse");
    const subjectSelect = document.getElementById("subject");
    const courseKey = courseSelect.value;

    subjectSelect.innerHTML = '<option value="">Select module</option>';

    if (!courseKey || !ISMT_COURSES[courseKey]) return;

    const modules = ISMT_COURSES[courseKey].modules;
    for (const [sem, subs] of Object.entries(modules)) {
        const group = document.createElement("optgroup");
        group.label = sem;
        subs.forEach(s => {
            const opt = document.createElement("option");
            opt.value = s;
            opt.textContent = s;
            group.appendChild(opt);
        });
        subjectSelect.appendChild(group);
    }
}

// ═══════════════════════════════════════════════════════════
// STUDENTS CRUD
// ═══════════════════════════════════════════════════════════

async function fetchStudents() {
    try {
        const res = await fetch(`${API}/students`);
        const students = await res.json();
        if (!res.ok) throw new Error(students.error);

        totalCount.textContent = students.length;

        let totalRes = 0;
        const courseSet = new Set();
        students.forEach(s => { totalRes += s.result_count || 0; courseSet.add(s.course); });
        totalResults.textContent = totalRes;
        totalCourses.textContent = courseSet.size;

        if (students.length > 0) {
            let marks = [];
            for (const s of students) {
                try {
                    const rRes = await fetch(`${API}/students/${s.id}/results`);
                    const rData = await rRes.json();
                    rData.forEach(r => marks.push(parseFloat(r.marks)));
                } catch {}
            }
            avgMarks.textContent = marks.length > 0 ? (marks.reduce((a, b) => a + b, 0) / marks.length).toFixed(1) : "--";
        }

        if (students.length === 0) {
            studentTableBody.innerHTML = '<tr><td colspan="6" class="empty-row">No students yet. Add one!</td></tr>';
            return;
        }

        studentTableBody.innerHTML = students.map((s, i) => `
            <tr style="animation: fadeInUp 0.4s ease ${i * 0.05}s both">
                <td><strong style="color:var(--text-muted)">${i + 1}</strong></td>
                <td><strong>${esc(s.name)}</strong></td>
                <td><span style="color:var(--primary-glow);font-weight:500;font-size:0.82rem">${esc(s.course)}</span></td>
                <td>${esc(s.email)}</td>
                <td><span class="count-badge" onclick="viewResults(${s.id}, '${esc(s.name)}')">${s.result_count || 0}</span></td>
                <td class="actions-cell">
                    <button class="btn-icon view" title="View Results" onclick="viewResults(${s.id}, '${esc(s.name)}')">&#128269;</button>
                    <button class="btn-icon" title="Modules" onclick="openStudentModules(${s.id}, '${esc(s.name)}')">&#128218;</button>
                    <button class="btn-icon edit" title="Edit" onclick="editStudent(${s.id})">&#9998;</button>
                    <button class="btn-icon delete" title="Delete" onclick="deleteStudent(${s.id}, '${esc(s.name)}')">&#128465;</button>
                </td>
            </tr>
        `).join("");
    } catch {
        studentTableBody.innerHTML = '<tr><td colspan="6" class="empty-row">Cannot connect to Flask server</td></tr>';
    }
}

function openStudentModal(student = null) {
    studentForm.reset();
    editStudentId.value = "";
    studentFormMsg.textContent = "";
    if (student) {
        studentModalTitle.textContent = "Edit Student";
        studentModalSub.textContent = "Update the student information";
        submitBtn.textContent = "Update Student";
        editStudentId.value = student.id;
        document.getElementById("name").value = student.name;
        document.getElementById("course").value = student.course;
        document.getElementById("email").value = student.email;
        document.getElementById("studentPassword").value = "";
        document.getElementById("studentPassword").placeholder = "Enter new password";
    } else {
        studentModalTitle.textContent = "Add New Student";
        studentModalSub.textContent = "Fill in the details below";
        submitBtn.textContent = "Add Student";
        document.getElementById("studentPassword").value = "ismt123";
        document.getElementById("studentPassword").placeholder = "Default: ismt123";
    }
    studentModal.classList.add("active");
}

async function editStudent(id) {
    try {
        const res = await fetch(`${API}/students/${id}`);
        const student = await res.json();
        if (!res.ok) throw new Error(student.error);
        openStudentModal(student);
    } catch (e) { showToast(e.message, "error"); }
}

studentForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = editStudentId.value;
    const name = document.getElementById("name").value.trim();
    const course = document.getElementById("course").value;
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("studentPassword").value.trim();

    if (!name || !course || !email) { showMsg(studentFormMsg, "All fields are required.", "error"); return; }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="loading-dots"><span></span><span></span><span></span></div> Saving...';

    try {
        const url = id ? `${API}/students/${id}` : `${API}/students`;
        const method = id ? "PUT" : "POST";
        const body = { name, course, email };
        if (password) body.password = password;
        const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showMsg(studentFormMsg, id ? "Student updated!" : "Student added!", "success");
        setTimeout(() => { studentModal.classList.remove("active"); fetchStudents(); }, 1000);
    } catch (err) { showMsg(studentFormMsg, err.message, "error"); }
    finally { submitBtn.disabled = false; submitBtn.textContent = id ? "Update Student" : "Add Student"; }
});

async function deleteStudent(id, name) {
    if (!confirm(`Delete "${name}" and all their results?`)) return;
    try {
        const res = await fetch(`${API}/students/${id}`, { method: "DELETE" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showToast(`"${name}" deleted`, "success");
        if (activeStudentId === id) closeResults();
        fetchStudents();
    } catch (e) { showToast(e.message, "error"); }
}

// ═══════════════════════════════════════════════════════════
// RESULTS CRUD
// ═══════════════════════════════════════════════════════════

async function viewResults(studentId, studentName) {
    activeStudentId = studentId;
    resultsTitle.textContent = `Results — ${studentName}`;
    resultsSection.style.display = "block";
    resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });

    try {
        const res = await fetch(`${API}/students/${studentId}/results`);
        const results = await res.json();
        if (!res.ok) throw new Error(results.error);

        if (results.length === 0) {
            resultsTableBody.innerHTML = '<tr><td colspan="6" class="empty-row">No results yet. Click "Add Result".</td></tr>';
            return;
        }

        resultsTableBody.innerHTML = results.map((r, i) => `
            <tr style="animation: fadeInUp 0.3s ease ${i * 0.05}s both">
                <td><strong style="color:var(--text-muted)">${i + 1}</strong></td>
                <td><strong>${esc(r.subject)}</strong></td>
                <td><strong>${r.marks}</strong></td>
                <td><span class="grade-badge ${gradeClass(r.grade)}">${esc(r.grade)}</span></td>
                <td>${esc(r.semester)}</td>
                <td class="actions-cell">
                    <button class="btn-icon edit" title="Edit" onclick='editResult(${JSON.stringify(r).replace(/'/g, "&#39;")})'>&#9998;</button>
                    <button class="btn-icon delete" title="Delete" onclick="deleteResult(${r.id})">&#128465;</button>
                </td>
            </tr>
        `).join("");
    } catch { resultsTableBody.innerHTML = '<tr><td colspan="6" class="empty-row">Error loading results</td></tr>'; }
}

function closeResults() { resultsSection.style.display = "none"; activeStudentId = null; }

async function openResultModal(studentId, result = null) {
    resultForm.reset();
    editResultId.value = "";
    resultStudentId.value = studentId;
    resultFormMsg.textContent = "";

    // Populate course dropdown from student data
    const courseSelect = document.getElementById("resultCourse");
    courseSelect.innerHTML = '<option value="">Loading courses...</option>';
    try {
        const res = await fetch(`${API}/students/${studentId}`);
        const student = await res.json();
        if (student.course && ISMT_COURSES[student.course]) {
            courseSelect.innerHTML = `<option value="${esc(student.course)}" selected>${esc(ISMT_COURSES[student.course].name)}</option>`;
            updateModuleOptions();
        }
    } catch {}

    if (result) {
        resultModalTitle.textContent = "Edit Result";
        resultModalSub.textContent = "Update the result details";
        resultSubmitBtn.textContent = "Update Result";
        editResultId.value = result.id;
        // Set course based on existing result
        const courseKey = Object.keys(ISMT_COURSES).find(k => {
            const mods = ISMT_COURSES[k].modules;
            return Object.values(mods).flat().includes(result.subject);
        });
        if (courseKey) {
            courseSelect.innerHTML = `<option value="${courseKey}" selected>${esc(ISMT_COURSES[courseKey].name)}</option>`;
            updateModuleOptions();
        }
        document.getElementById("subject").value = result.subject;
        document.getElementById("marks").value = result.marks;
        document.getElementById("semester").value = result.semester;
    } else {
        resultModalTitle.textContent = "Add Result";
        resultModalSub.textContent = "Enter academic result";
        resultSubmitBtn.textContent = "Add Result";
    }

    const name = resultsTitle.textContent.replace("Results — ", "");
    resultStudentName.innerHTML = `&#127891; Result for: <strong>${esc(name)}</strong>`;
    resultModal.classList.add("active");
}

function editResult(result) { openResultModal(result.student_id, result); }

resultForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = editResultId.value;
    const studentId = resultStudentId.value;
    const subject = document.getElementById("subject").value;
    const marks = document.getElementById("marks").value;
    const semester = document.getElementById("semester").value;

    if (!subject || !marks || !semester) { showMsg(resultFormMsg, "All fields are required.", "error"); return; }

    resultSubmitBtn.disabled = true;
    resultSubmitBtn.innerHTML = '<div class="loading-dots"><span></span><span></span><span></span></div> Saving...';

    try {
        const url = id ? `${API}/results/${id}` : `${API}/students/${studentId}/results`;
        const method = id ? "PUT" : "POST";
        const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subject, marks: parseFloat(marks), semester }) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showMsg(resultFormMsg, id ? "Result updated!" : "Result added!", "success");
        setTimeout(() => { resultModal.classList.remove("active"); viewResults(activeStudentId, resultsTitle.textContent.replace("Results — ", "")); fetchStudents(); }, 800);
    } catch (err) { showMsg(resultFormMsg, err.message, "error"); }
    finally { resultSubmitBtn.disabled = false; resultSubmitBtn.textContent = id ? "Update Result" : "Add Result"; }
});

async function deleteResult(id) {
    if (!confirm("Delete this result?")) return;
    try {
        const res = await fetch(`${API}/results/${id}`, { method: "DELETE" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showToast("Result deleted", "success");
        viewResults(activeStudentId, resultsTitle.textContent.replace("Results — ", ""));
        fetchStudents();
    } catch (e) { showToast(e.message, "error"); }
}

// ═══════════════════════════════════════════════════════════
// TEACHERS CRUD
// ═══════════════════════════════════════════════════════════

const teacherTableBody  = document.getElementById("teacherTableBody");
const teacherModal      = document.getElementById("teacherModal");
const teacherForm       = document.getElementById("teacherForm");
const teacherModalTitle = document.getElementById("teacherModalTitle");
const teacherModalSub   = document.getElementById("teacherModalSub");
const teacherFormMsg    = document.getElementById("teacherFormMessage");
const editTeacherId     = document.getElementById("editTeacherId");
const teacherSubmitBtn  = document.getElementById("teacherSubmitBtn");
const assignModal       = document.getElementById("assignModal");
let currentAssignTeacherId = null;

document.getElementById("addTeacherBtn").addEventListener("click", () => openTeacherModal());
document.getElementById("refreshTeachersBtn").addEventListener("click", () => fetchTeachers());
document.getElementById("closeTeacherModal").addEventListener("click", () => teacherModal.classList.remove("active"));
document.getElementById("closeAssignModal").addEventListener("click", () => assignModal.classList.remove("active"));
teacherModal.addEventListener("click", (e) => { if (e.target === teacherModal) teacherModal.classList.remove("active"); });
assignModal.addEventListener("click", (e) => { if (e.target === assignModal) assignModal.classList.remove("active"); });

async function fetchTeachers() {
    try {
        const res = await fetch(`${API}/teachers`);
        const teachers = await res.json();
        if (!res.ok) throw new Error(teachers.error);

        if (teachers.length === 0) {
            teacherTableBody.innerHTML = '<tr><td colspan="7" class="empty-row">No teachers yet. Add one!</td></tr>';
            return;
        }

        teacherTableBody.innerHTML = teachers.map((t, i) => `
            <tr style="animation: fadeInUp 0.4s ease ${i * 0.05}s both">
                <td><strong style="color:var(--text-muted)">${i + 1}</strong></td>
                <td><strong>${esc(t.name)}</strong></td>
                <td><span style="color:var(--primary-glow);font-weight:500;font-size:0.82rem">${esc(t.department || '-')}</span></td>
                <td>${esc(t.email)}</td>
                <td>${esc(t.phone || '-')}</td>
                <td><span class="count-badge" onclick="openAssignModal(${t.id}, '${esc(t.name)}')">${t.student_count || 0}</span></td>
                <td class="actions-cell">
                    <button class="btn-icon view" title="Assign Students" onclick="openAssignModal(${t.id}, '${esc(t.name)}')">&#128101;</button>
                    <button class="btn-icon" title="Subjects Taught" onclick="openTeacherModules(${t.id}, '${esc(t.name)}')">&#128218;</button>
                    <button class="btn-icon edit" title="Edit" onclick="editTeacher(${t.id})">&#9998;</button>
                    <button class="btn-icon delete" title="Delete" onclick="deleteTeacher(${t.id}, '${esc(t.name)}')">&#128465;</button>
                </td>
            </tr>
        `).join("");
    } catch {
        teacherTableBody.innerHTML = '<tr><td colspan="7" class="empty-row">Cannot connect to Flask server</td></tr>';
    }
}

function openTeacherModal(teacher = null) {
    teacherForm.reset();
    editTeacherId.value = "";
    teacherFormMsg.textContent = "";
    if (teacher) {
        teacherModalTitle.textContent = "Edit Teacher";
        teacherModalSub.textContent = "Update teacher information";
        teacherSubmitBtn.textContent = "Update Teacher";
        editTeacherId.value = teacher.id;
        document.getElementById("teacherNameInput").value = teacher.name;
        document.getElementById("teacherDept").value = teacher.department || "";
        document.getElementById("teacherEmailInput").value = teacher.email;
        document.getElementById("teacherPhone").value = teacher.phone || "";
        document.getElementById("teacherPasswordInput").value = "";
        document.getElementById("teacherPasswordInput").placeholder = "Enter new password";
    } else {
        teacherModalTitle.textContent = "Add New Teacher";
        teacherModalSub.textContent = "Fill in the teacher details";
        teacherSubmitBtn.textContent = "Add Teacher";
        document.getElementById("teacherPasswordInput").value = "ismt123";
        document.getElementById("teacherPasswordInput").placeholder = "Default: ismt123";
    }
    teacherModal.classList.add("active");
}

async function editTeacher(id) {
    try {
        const res = await fetch(`${API}/teachers`);
        const teachers = await res.json();
        const teacher = teachers.find(t => t.id === id);
        if (teacher) openTeacherModal(teacher);
    } catch (e) { showToast(e.message, "error"); }
}

teacherForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = editTeacherId.value;
    const name = document.getElementById("teacherNameInput").value.trim();
    const department = document.getElementById("teacherDept").value;
    const email = document.getElementById("teacherEmailInput").value.trim();
    const phone = document.getElementById("teacherPhone").value.trim();
    const password = document.getElementById("teacherPasswordInput").value.trim();

    if (!name || !department || !email) { showMsg(teacherFormMsg, "Name, department, and email are required.", "error"); return; }

    teacherSubmitBtn.disabled = true;
    teacherSubmitBtn.innerHTML = '<div class="loading-dots"><span></span><span></span><span></span></div> Saving...';

    try {
        const url = id ? `${API}/teachers/${id}` : `${API}/teachers`;
        const method = id ? "PUT" : "POST";
        const body = { name, department, email, phone };
        if (password) body.password = password;
        const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showMsg(teacherFormMsg, id ? "Teacher updated!" : "Teacher added!", "success");
        setTimeout(() => { teacherModal.classList.remove("active"); fetchTeachers(); }, 1000);
    } catch (err) { showMsg(teacherFormMsg, err.message, "error"); }
    finally { teacherSubmitBtn.disabled = false; teacherSubmitBtn.textContent = id ? "Update Teacher" : "Add Teacher"; }
});

async function deleteTeacher(id, name) {
    if (!confirm(`Delete "${name}" and all their assignments?`)) return;
    try {
        const res = await fetch(`${API}/teachers/${id}`, { method: "DELETE" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showToast(`"${name}" deleted`, "success");
        fetchTeachers();
    } catch (e) { showToast(e.message, "error"); }
}

// ═══════════════════════════════════════════════════════════
// ASSIGN STUDENTS TO TEACHER
// ═══════════════════════════════════════════════════════════

async function openAssignModal(teacherId, teacherName) {
    currentAssignTeacherId = teacherId;
    document.getElementById("assignTeacherName").textContent = `Select students for ${teacherName}`;
    const listEl = document.getElementById("assignStudentList");

    try {
        const [studentsRes, assignedRes] = await Promise.all([
            fetch(`${API}/students`),
            fetch(`${API}/teachers/${teacherId}/students`)
        ]);
        const students = await studentsRes.json();
        const assigned = await assignedRes.json();
        const assignedIds = new Set(assigned.map(s => s.id));

        if (students.length === 0) {
            listEl.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:2rem;">No students in the system.</p>';
        } else {
            listEl.innerHTML = students.map(s => `
                <label style="display:flex;align-items:center;gap:0.8rem;padding:0.6rem;border-bottom:1px solid var(--border);cursor:pointer;">
                    <input type="checkbox" value="${s.id}" ${assignedIds.has(s.id) ? 'checked' : ''} class="assign-check">
                    <span><strong>${esc(s.name)}</strong> <span style="color:var(--text-muted);font-size:0.82rem">(${esc(s.course)})</span></span>
                </label>
            `).join("");
        }

        document.getElementById("saveAssignments").onclick = () => saveAssignments(teacherId);
        assignModal.classList.add("active");
    } catch (err) { showToast("Error loading students", "error"); }
}

async function saveAssignments(teacherId) {
    const checks = document.querySelectorAll(".assign-check");
    const selectedIds = [];
    checks.forEach(c => { if (c.checked) selectedIds.push(parseInt(c.value)); });

    try {
        // Get current assignments
        const assignedRes = await fetch(`${API}/teachers/${teacherId}/students`);
        const currentAssigned = await assignedRes.json();
        const currentIds = new Set(currentAssigned.map(s => s.id));

        // Add new assignments
        for (const sid of selectedIds) {
            if (!currentIds.has(sid)) {
                await fetch(`${API}/teachers/${teacherId}/students/${sid}`, { method: "POST" });
            }
        }
        // Remove unselected
        for (const sid of currentIds) {
            if (!selectedIds.includes(sid)) {
                await fetch(`${API}/teachers/${teacherId}/students/${sid}`, { method: "DELETE" });
            }
        }

        showToast("Assignments updated!", "success");
        assignModal.classList.remove("active");
        fetchTeachers();
    } catch (err) { showToast("Error saving assignments", "error"); }
}

// ─── Init teachers on load ───
fetchTeachers();

// ═══════════════════════════════════════════════════════════
// MODULES / SUBJECTS (course -> module, teacher & student links)
// ═══════════════════════════════════════════════════════════

let ALL_MODULES = [];
const teacherModulesModal = document.getElementById("teacherModulesModal");
const studentModulesModal = document.getElementById("studentModulesModal");
const tmModuleList = document.getElementById("tmModuleList");
const smModuleList = document.getElementById("smModuleList");
let tmTeacherId = null;
let smStudentId = null;

async function loadAllModules() {
    try {
        const res = await fetch(`${API}/modules`);
        const mods = await res.json();
        ALL_MODULES = mods.sort((a, b) => a.course.localeCompare(b.course) || a.semester.localeCompare(b.semester));
    } catch {}
}

// build a course-grouped checkbox list; prefix distinguishes the two modals
function moduleChecklistHTML(modules, selectedSet, prefix) {
    let html = "";
    let lastCourse = "";
    modules.forEach(m => {
        if (m.course !== lastCourse) {
            html += `<p style="margin:.7rem 0 .3rem;font-weight:800;color:var(--primary);font-size:.82rem;">${esc(m.course)}</p>`;
            lastCourse = m.course;
        }
        const checked = selectedSet.has(m.id) ? "checked" : "";
        html += `
            <label style="display:flex;align-items:center;gap:.7rem;padding:.4rem .2rem;border-bottom:1px solid var(--border);cursor:pointer;font-size:.88rem;">
                <input type="checkbox" class="mod-check mod-${prefix}" value="${m.id}" ${checked}>
                <span><strong>${esc(m.module)}</strong> <span style="color:var(--text-muted)">· ${esc(m.semester)}</span></span>
            </label>`;
    });
    return html;
}

function currentChecked(prefix) {
    const ids = [];
    document.querySelectorAll(`.mod-${prefix}:checked`).forEach(el => ids.push(parseInt(el.value)));
    return ids;
}

// ---- Teacher subjects ----
async function openTeacherModules(tid, name) {
    tmTeacherId = tid;
    document.getElementById("tmModalTitle").textContent = `Subjects taught by ${name}`;
    if (!ALL_MODULES.length) await loadAllModules();
    try {
        const taught = await (await fetch(`${API}/teachers/${tid}/modules`)).json();
        const set = new Set(taught.map(m => m.id));
        tmModuleList.innerHTML = moduleChecklistHTML(ALL_MODULES, set, "tm");
        teacherModulesModal.classList.add("active");
    } catch (e) { showToast("Error loading subjects", "error"); }
}

async function saveTeacherModules() {
    if (!tmTeacherId) return;
    try {
        const current = await (await fetch(`${API}/teachers/${tmTeacherId}/modules`)).json();
        const currentIds = new Set(current.map(m => m.id));
        const selected = new Set(currentChecked("tm"));
        const addOps = [...selected].filter(id => !currentIds.has(id));
        const delOps = [...currentIds].filter(id => !selected.has(id));
        for (const id of addOps) await fetch(`${API}/teachers/${tmTeacherId}/modules`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ module_id: id }) });
        for (const id of delOps) await fetch(`${API}/teachers/${tmTeacherId}/modules/${id}`, { method: "DELETE" });
        showToast("Subjects updated!", "success");
        teacherModulesModal.classList.remove("active");
        fetchTeachers();
    } catch (e) { showToast("Error saving subjects", "error"); }
}

// ---- Student enrollment ----
async function openStudentModules(sid, name) {
    smStudentId = sid;
    document.getElementById("smModalTitle").textContent = `Enrolled subjects for ${name}`;
    if (!ALL_MODULES.length) await loadAllModules();
    try {
        const enrolled = await (await fetch(`${API}/students/${sid}/modules`)).json();
        const set = new Set(enrolled.map(m => m.id));
        smModuleList.innerHTML = moduleChecklistHTML(ALL_MODULES, set, "sm");
        studentModulesModal.classList.add("active");
    } catch (e) { showToast("Error loading enrollment", "error"); }
}

async function saveStudentModules() {
    if (!smStudentId) return;
    try {
        const current = await (await fetch(`${API}/students/${smStudentId}/modules`)).json();
        const currentIds = new Set(current.map(m => m.id));
        const selected = new Set(currentChecked("sm"));
        const add = [...selected].filter(id => !currentIds.has(id));
        const del = [...currentIds].filter(id => !selected.has(id));
        for (const id of add) await fetch(`${API}/students/${smStudentId}/modules`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ module_id: id }) });
        for (const id of del) await fetch(`${API}/students/${smStudentId}/modules/${id}`, { method: "DELETE" });
        showToast("Enrollment updated!", "success");
        studentModulesModal.classList.remove("active");
        fetchStudents();
    } catch (e) { showToast("Error saving enrollment", "error"); }
}

document.getElementById("closeTMModal").addEventListener("click", () => teacherModulesModal.classList.remove("active"));
document.getElementById("closeSMModal").addEventListener("click", () => studentModulesModal.classList.remove("active"));
teacherModulesModal.addEventListener("click", (e) => { if (e.target === teacherModulesModal) teacherModulesModal.classList.remove("active"); });
studentModulesModal.addEventListener("click", (e) => { if (e.target === studentModulesModal) studentModulesModal.classList.remove("active"); });
document.getElementById("saveTMModules").addEventListener("click", saveTeacherModules);
document.getElementById("saveSMModules").addEventListener("click", saveStudentModules);
loadAllModules();

// ---- Module directory (admin dashboard) ----
async function loadModuleSummary() {
    try {
        const filters = document.getElementById("moduleCourseFilter");
        if (filters.options.length <= 1) {
            const courses = await (await fetch(`${API}/courses`)).json();
            filters.innerHTML = '<option value="">All Courses</option>' +
                courses.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
        }
        const course = filters.value;
        const res = await fetch(`${API}/modules/summary?course=${encodeURIComponent(course)}`);
        const mods = await res.json();
        const body = document.getElementById("moduleSummaryBody");
        if (!mods.length) {
            body.innerHTML = `<tr><td colspan="5" class="empty-row">No modules found for this filter.</td></tr>`;
            return;
        }
        body.innerHTML = mods.map((m, i) => `
            <tr style="animation: fadeInUp 0.3s ease ${Math.min(i * 0.02, 0.4)}s both">
                <td><span style="color:var(--primary);font-weight:600;font-size:.82rem">${esc(m.course)}</span></td>
                <td>${esc(m.semester)}</td>
                <td><strong>${esc(m.module)}</strong></td>
                <td>${m.teachers ? esc(m.teachers) : '<span style="color:var(--text-muted)">No teacher assigned</span>'}</td>
                <td>${m.enrolled} student${m.enrolled === 1 ? "" : "s"}</td>
            </tr>`).join("");
    } catch (e) { showToast("Error loading module directory", "error"); }
}

document.getElementById("moduleCourseFilter").addEventListener("change", loadModuleSummary);
document.getElementById("refreshModulesBtn").addEventListener("click", loadModuleSummary);
loadModuleSummary();

// ═══════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════

function showMsg(el, text, type) {
    el.textContent = text;
    el.className = `form-message ${type}`;
    setTimeout(() => { el.textContent = ""; el.className = "form-message"; }, 4000);
}

function esc(text) {
    const d = document.createElement("div");
    d.textContent = text;
    return d.innerHTML;
}

function gradeClass(grade) {
    if (!grade) return "";
    return "grade-" + grade.replace("+", "-plus");
}

function showToast(message, type = "success") {
    const toast = document.createElement("div");
    toast.style.cssText = `
        position:fixed;bottom:2rem;right:2rem;z-index:9999;
        padding:0.8rem 1.5rem;border-radius:10px;font-size:0.88rem;font-weight:600;
        color:#fff;box-shadow:0 8px 30px rgba(0,0,0,0.2);animation:fadeInUp 0.4s ease;
        max-width:350px;font-family:'Inter',sans-serif;
    `;
    toast.style.background = type === "success" ? "linear-gradient(135deg,#10b981,#059669)" : "linear-gradient(135deg,#ef4444,#dc2626)";
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = "0"; toast.style.transition = "opacity 0.3s"; }, 2500);
    setTimeout(() => toast.remove(), 3000);
}

// ═══════════════════════════════════════════════════════════
// MESSAGES / INQUIRIES
// ═══════════════════════════════════════════════════════════

const messageTableBody = document.getElementById("messageTableBody");
const messageModal     = document.getElementById("messageModal");

document.getElementById("refreshMessagesBtn").addEventListener("click", fetchMessages);
document.getElementById("closeMessageModal").addEventListener("click", () => messageModal.classList.remove("active"));
messageModal.addEventListener("click", (e) => { if (e.target === messageModal) messageModal.classList.remove("active"); });

async function fetchMessages() {
    try {
        const res = await fetch(`${API}/messages`);
        const messages = await res.json();
        if (!res.ok) throw new Error(messages.error);

        if (messages.length === 0) {
            messageTableBody.innerHTML = '<tr><td colspan="7" class="empty-row">No messages yet.</td></tr>';
            return;
        }

        messageTableBody.innerHTML = messages.map((m, i) => `
            <tr style="animation: fadeInUp 0.4s ease ${i * 0.05}s both; ${!m.is_read ? 'background:rgba(233,69,96,0.04);' : ''}">
                <td><strong style="color:var(--text-muted)">${i + 1}</strong></td>
                <td><strong>${esc(m.name)}</strong></td>
                <td>${esc(m.email)}</td>
                <td>${esc(m.subject)}</td>
                <td>${new Date(m.created_at).toLocaleDateString()}</td>
                <td>${m.is_read ? '<span style="color:var(--success);font-weight:600;font-size:0.82rem;">Read</span>' : '<span style="color:#e94560;font-weight:600;font-size:0.82rem;">New</span>'}</td>
                <td class="actions-cell">
                    <button class="btn-icon view" title="View" onclick="viewMessage(${m.id})">&#128065;</button>
                    <button class="btn-icon delete" title="Delete" onclick="deleteMessage(${m.id})">&#128465;</button>
                </td>
            </tr>
        `).join("");
    } catch {
        messageTableBody.innerHTML = '<tr><td colspan="7" class="empty-row">Error loading messages</td></tr>';
    }
}

async function viewMessage(id) {
    try {
        const res = await fetch(`${API}/messages`);
        const messages = await res.json();
        const m = messages.find(msg => msg.id === id);
        if (!m) return;

        document.getElementById("messageModalFrom").textContent = `From ${m.name}`;
        document.getElementById("messageModalInfo").innerHTML = `&#128231; ${esc(m.email)}${m.phone ? ' &bull; &#9742; ' + esc(m.phone) : ''}`;
        document.getElementById("messageModalSubject").value = m.subject;
        document.getElementById("messageModalBody").value = m.message;
        document.getElementById("messageModalContact").value = m.email + (m.phone ? ' | ' + m.phone : '');
        document.getElementById("messageModalDate").value = new Date(m.created_at).toLocaleString();

        messageModal.classList.add("active");

        // Mark as read
        if (!m.is_read) {
            await fetch(`${API}/messages/${id}`, { method: "PUT" });
            fetchMessages();
        }
    } catch (e) { showToast(e.message, "error"); }
}

async function deleteMessage(id) {
    if (!confirm("Delete this message?")) return;
    try {
        const res = await fetch(`${API}/messages/${id}`, { method: "DELETE" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        showToast("Message deleted", "success");
        fetchMessages();
    } catch (e) { showToast(e.message, "error"); }
}

// Init messages on load
fetchMessages();
