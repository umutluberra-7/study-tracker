import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router';
import { getCourse, deleteCourse } from '../api/courses.js';
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
} from '../api/tasks.js';
import TaskForm from '../components/TaskForm.jsx';
import TaskList from '../components/TaskList.jsx';

const LIMIT = 5;

export default function CoursePage() {
  const { id } = useParams();
  return <CourseDetails key={id} id={id} />;
}

function CourseDetails({ id }) {
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);

      try {
        const courseData = await getCourse(id);
        const taskData = await getTasks({
          course: id,
          page,
          limit: LIMIT,
        });

        if (active) {
          setCourse(courseData);
          setTasks(taskData.items);
          setTotal(taskData.total);

          const lastPage = Math.max(
            1, Math.ceil(taskData.total / LIMIT)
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

    loadData();

    return () => {
      active = false;
    };
  }, [id, page, revision]);

  function reload() {
    setRevision((previous) => previous + 1);
  }

  async function handleCreate(data) {
    await createTask({ ...data, course: id });
    setPage(1);
    reload();
  }

  async function handleStatusChange(taskId, status) {
    setBusy(true);
    setError('');

    try {
      await updateTask(taskId, { status });
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteTask(taskId) {
    if (!window.confirm('Delete this task?')) return;

    setBusy(true);
    setError('');

    try {
      await deleteTask(taskId);
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteCourse() {
    if (!window.confirm('Delete this course?')) return;

    setBusy(true);
    setError('');

    try {
      await deleteCourse(id);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <section>
      <Link to="/">Back to all tasks</Link>

      {error && <p className="error">{error}</p>}

      {loading && <p>Loading course...</p>}

      {course && (
        <>
          <h1>{course.code}: {course.name}</h1>

          <button
            disabled={busy}
            onClick={handleDeleteCourse}
          >
            Delete course
          </button>

          <TaskForm
            courses={[course]}
            onCreate={handleCreate}
          />

          <h2>Course tasks ({total})</h2>

          {!loading && (
            <TaskList
              tasks={tasks}
              onStatusChange={handleStatusChange}
              onDelete={handleDeleteTask}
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
        </>
      )}
    </section>
  );
}
