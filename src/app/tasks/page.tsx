import { TaskList } from "@/components/TaskList";

export default function TasksPage() {
  return (
    <main className="w-full max-w-2xl mx-auto p-6 flex flex-col gap-8 pb-24">
      <h1 className="text-2xl font-semibold">One-off tasks</h1>
      <TaskList />
    </main>
  );
}
