import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getCourses, createCourse } from '../api/courses.js';
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
} from '../api/tasks.js';
import TaskForm from '../components/TaskForm.jsx';
import CourseForm from '../components/CourseForm.jsx';
import TaskList from '../components/TaskList.jsx';

const LIMIT = 5;

export default function TasksPage() {
  const [courses, setCourses] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [status, setStatus] = useState('');
  const [course, setCourse] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    getCourses()
      .then(setCourses)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    let active = true;

    async function loadTasks() {
      setLoading(true);

      try {
        const data = await getTasks({
          status,
          course,
          page,
          limit: LIMIT,
        });

        if (active) {
          setTasks(data.items);
          setTotal(data.total);

          const lastPage = Math.max(
            1, Math.ceil(data.total / LIMIT)
          );

          if (page > lastPage) {
            setPage(lastPage);
          }
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadTasks();

    return () => {
      active = false;
    };
  }, [status, course, page, revision]);

  function reload() {
    setRevision((previous) => previous + 1);
  }

  async function handleCreateCourse(data) {
    const newCourse = await createCourse(data);
    setCourses((previous) => [...previous, newCourse]);
  }

  async function handleCreate(data) {
    await createTask(data);
    setPage(1);
    reload();
  }

  async function handleStatusChange(id, newStatus) {
    setBusy(true);
    setError('');

    try {
      await updateTask(id, { status: newStatus });
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this task?')) return;

    setBusy(true);
    setError('');

    try {
      await deleteTask(id);
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <section>
      <h1>Study Tasks</h1>

      {error && <p className="error">{error}</p>}

      <TaskForm
        courses={courses}
        onCreate={handleCreate}
      />

      <h2>Filters</h2>

      <div className="filters">
        <label>
          Status
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
              setError('');
            }}
          >
            <option value="">All statuses</option>
            <option value="todo">Todo</option>
            <option value="doing">Doing</option>
            <option value="done">Done</option>
          </select>
        </label>

        <label>
          Course
          <select
            value={course}
            onChange={(e) => {
              setCourse(e.target.value);
              setPage(1);
              setError('');
            }}
          >
            <option value="">All courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code}: {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <h2>Tasks ({total})</h2>

      {loading ? (
        <p>Loading tasks...</p>
      ) : (
        <TaskList
          tasks={tasks}
          onStatusChange={handleStatusChange}
          onDelete={handleDelete}
          busy={busy}
        />
      )}

      <div className="pagination">
        <button
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => p - 1)}
        >
          Previous
        </button>

        <span>Page {page} of {totalPages}</span>

        <button
          disabled={page >= totalPages || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </button>
      </div>

      <CourseForm onCreate={handleCreateCourse} />

      <h2>Courses</h2>
      <ul>
        {courses.map((c) => (
          <li key={c.id}>
            <Link to={`/courses/${c.id}`}>
              {c.code}: {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
