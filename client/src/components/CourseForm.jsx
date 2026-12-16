import { useState } from 'react';

export default function CourseForm({ onCreate }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      await onCreate({ name, code });
      setName('');
      setCode('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Add course</h2>

      {error && <p className="error">{error}</p>}

      <label>
        Course name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          minLength={2}
          maxLength={80}
        />
      </label>

      <label>
        Course code
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          required
        />
      </label>

      <button disabled={saving}>
        {saving ? 'Adding...' : 'Add course'}
      </button>
    </form>
  );
}
