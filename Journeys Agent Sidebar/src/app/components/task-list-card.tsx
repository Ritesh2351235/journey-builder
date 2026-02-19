import { useState } from 'react';
import { CheckSquare, Square, User, ChevronDown, ChevronUp } from 'lucide-react';

interface Task {
  id: string;
  title: string;
  completed: boolean;
}

interface TaskListCardProps {
  id: string;
  title: string;
  description: string;
  assignee: string;
  assigneeAvatar?: string;
  timestamp?: string;
  details?: {
    label: string;
    value: string;
  }[];
  initialTasks: Task[];
}

export function TaskListCard({
  id,
  title,
  description,
  assignee,
  assigneeAvatar,
  timestamp = '3h',
  details,
  initialTasks,
}: TaskListCardProps) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [isMinimized, setIsMinimized] = useState(true);

  const handleToggleTask = (taskId: string) => {
    setTasks(
      tasks.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const allCompleted = tasks.every((task) => task.completed);

  return (
    <div className="border border-gray-200 rounded-lg shadow-sm bg-white">
      {/* Header */}
      <div
        className={`p-4 border-b border-gray-200 ${isMinimized ? 'cursor-pointer hover:bg-gray-50' : ''}`}
        onClick={() => isMinimized && setIsMinimized(false)}
      >
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className={`${allCompleted ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'} text-xs px-2 py-0.5 rounded-full flex items-center gap-1.5`}
              >
                {allCompleted ? <CheckSquare className="w-4 h-4" /> : <CheckSquare className="w-4 h-4" />}
                {allCompleted ? 'Completed' : 'In Progress'}
              </span>
              <span className="text-xs text-gray-500">{timestamp}</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsMinimized(!isMinimized);
            }}
            className="ml-2 p-1.5 hover:bg-gray-100 rounded-md transition-colors"
            aria-label={isMinimized ? 'Expand' : 'Minimize'}
          >
            {isMinimized ? (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronUp className="w-5 h-5 text-gray-500" />
            )}
          </button>
        </div>

        {/* Assignee */}
        {!isMinimized && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center">
              {assigneeAvatar ? (
                <img
                  src={assigneeAvatar}
                  alt={assignee}
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <User className="w-4 h-4 text-blue-600" />
              )}
            </div>
            <span>Assigned to {assignee}</span>
          </div>
        )}
      </div>

      {/* Body */}
      {!isMinimized && (
        <div className="p-4">
          <p className="text-sm text-gray-700 leading-relaxed mb-3">{description}</p>

          {/* Details */}
          {details && details.length > 0 && (
            <div className="bg-gray-50 rounded-md p-3 mb-3 space-y-1.5">
              {details.map((detail, index) => (
                <div key={index} className="flex justify-between text-sm">
                  <span className="text-gray-600">{detail.label}:</span>
                  <span className="text-gray-900 font-medium">{detail.value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Progress bar */}
          <div className="mb-3">
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="text-gray-600">Progress</span>
              <span className="text-gray-900 font-medium">
                {tasks.filter((task) => task.completed).length} of {initialTasks.length} completed
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${(tasks.filter((task) => task.completed).length / initialTasks.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Task list */}
          <div className="space-y-2">
            {tasks.map((task) => (
              <button
                key={task.id}
                onClick={() => handleToggleTask(task.id)}
                className="w-full flex items-center gap-3 p-2.5 rounded-md hover:bg-gray-50 transition-colors text-left"
              >
                {task.completed ? (
                  <CheckSquare className="w-5 h-5 text-blue-600 flex-shrink-0" />
                ) : (
                  <Square className="w-5 h-5 text-gray-400 flex-shrink-0" />
                )}
                <span
                  className={`text-sm ${
                    task.completed
                      ? 'text-gray-500 line-through'
                      : 'text-gray-900'
                  }`}
                >
                  {task.title}
                </span>
              </button>
            ))}
          </div>

          {/* Completion message */}
          {allCompleted && (
            <div className="mt-3 bg-green-50 text-green-700 p-3 rounded-md text-center">
              <div className="flex items-center justify-center gap-2">
                <CheckSquare className="w-4 h-4" />
                <span className="font-semibold">All tasks completed!</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}