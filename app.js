/**
 * STUDENT PRODUCTIVITY DASHBOARD - FRONTEND APPLICATION
 * Framework: AngularJS 1.8.x
 * Single Frontend JS Architecture (app.js)
 */

(function () {
  'use strict';

  // Initialize AngularJS App
  const app = angular.module('studentApp');

  // Main Dashboard Controller
  app.controller('DashboardController', ['$scope', '$http', '$interval', '$timeout', '$q', 'DashboardDataService', '$window', function ($scope, $http, $interval, $timeout, $q, DashboardDataService, $window) {
    $scope.isLoading = false;
    $scope.dataError = '';
    $scope.authError = '';
    $scope.isAuthenticated = false;
    $scope.seedMode = DashboardDataService.seedEnabled;

    // -------------------------------------------------------------
    // 1. STATE & NAVIGATION
    // -------------------------------------------------------------
    $scope.currentSection = 'landing'; // landing, dashboard, tasks, calendar, timetable, subjects, notes, goals, productivity, focus, settings
    $scope.today = new Date();
    $scope.greeting = 'Good Morning 👋';
    $scope.currentQuote = {
      text: 'Small steps every day lead to massive results by semester end.',
      author: 'James Clear'
    };

    // User State
    $scope.currentUser = {
      name: 'Alex Morgan',
      email: 'alex.morgan@college.edu',
      course: 'B.Tech Computer Engineering',
      semester: '6th Semester',
      college: 'Apex Institute of Technology'
    };

    // Summary Cards Data
    $scope.summary = {
      totalTasks: 6,
      completedTasks: 3,
      todayStudyFormatted: '3h 25m',
      overallAttendance: 87,
      streakDays: 7
    };

    // Quotes pool
    const motivationalQuotes = [
      { text: "Small steps every day lead to massive results by semester end.", author: "James Clear" },
      { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
      { text: "Focus on progress, not perfection.", author: "Bill Phillips" },
      { text: "Success is the sum of small efforts repeated day in and day out.", author: "Robert Collier" },
      { text: "The expert in anything was once a beginner.", author: "Helen Hayes" }
    ];

    // Toast Notification System
    $scope.toasts = [];
    $scope.showToast = function (msg) {
      const toast = { id: Date.now(), message: msg };
      $scope.toasts.push(toast);
      $timeout(function () {
        $scope.toasts = $scope.toasts.filter(t => t.id !== toast.id);
      }, 3500);
    };

    // Update greeting based on hour
    function updateGreeting() {
      const hour = new Date().getHours();
      if (hour < 12) {
        $scope.greeting = 'Good Morning 👋';
      } else if (hour < 17) {
        $scope.greeting = 'Good Afternoon ☀️';
      } else {
        $scope.greeting = 'Good Evening 🌙';
      }
    }
    updateGreeting();

    $scope.refreshQuote = function () {
      const rand = Math.floor(Math.random() * motivationalQuotes.length);
      $scope.currentQuote = motivationalQuotes[rand];
    };

    $scope.setSection = function (sec) {
      if (sec === 'landing') {
        $scope.currentSection = 'landing';
        if ($window.location.hash !== '#/landing') $window.location.hash = '/landing';
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (!$scope.isAuthenticated) {
        $scope.currentSection = 'landing';
        $window.location.hash = '/landing';
        $scope.openAuthModal('login');
        return;
      }
      $scope.currentSection = sec;
      if ($window.location.hash !== '#/' + sec) {
        $window.location.hash = '/' + sec;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (sec === 'calendar') {
        $scope.buildCalendar();
      }
    };

    const validSections = ['landing', 'dashboard', 'tasks', 'calendar', 'timetable', 'subjects', 'notes', 'goals', 'productivity', 'focus', 'settings'];
    const hashSection = ($window.location.hash || '').replace(/^#\/?/, '');
    if (hashSection && validSections.indexOf(hashSection) !== -1) {
      if (hashSection === 'landing') $scope.currentSection = 'landing';
      else $window.location.replace('#/landing');
    }
    if (hashSection && validSections.indexOf(hashSection) === -1) $window.location.replace('404.html');
    $window.addEventListener('hashchange', function () {
      const section = ($window.location.hash || '').replace(/^#\/?/, '');
      if (!section) {
        $scope.$applyAsync(function () { $scope.currentSection = 'landing'; });
        return;
      }
      if (validSections.indexOf(section) === -1) {
        $window.location.replace('/404.html');
        return;
      }
      if (section !== 'landing' && !$scope.isAuthenticated) {
        $window.location.replace('#/landing');
        $scope.$applyAsync(function () { $scope.currentSection = 'landing'; $scope.openAuthModal('login'); });
        return;
      }
      $scope.$applyAsync(function () { $scope.currentSection = section; });
    });

    // -------------------------------------------------------------
    // 2. DATA SYNCHRONIZATION WITH BACKEND (REST API)
    // -------------------------------------------------------------
    $scope.tasks = [];
    $scope.subjects = [];
    $scope.notes = [];
    $scope.goals = [];
    $scope.events = [];
    $scope.timetable = [];
    $scope.productivity = {};

    $scope.refreshAllData = function () {
      $scope.isLoading = true;
      $scope.dataError = '';

      $q.all([
        DashboardDataService.getTasks(),
        DashboardDataService.getSubjects(),
        DashboardDataService.getNotes(),
        DashboardDataService.getGoals(),
        DashboardDataService.getEvents(),
        DashboardDataService.getTimetable(),
        DashboardDataService.getProductivity()
      ]).then(function (responses) {
        $scope.tasks = responses[0].data;
        $scope.subjects = responses[1].data;
        $scope.notes = responses[2].data;
        $scope.goals = responses[3].data;
        $scope.events = responses[4].data;
        $scope.timetable = responses[5].data;
        $scope.productivity = responses[6].data;
        formatStudyTime(responses[6].data.todayStudyMinutes || responses[6].data.studyMinutesToday);
        $scope.buildCalendar();
        updateSummaryStats();
      }).catch(function (error) {
        $scope.dataError = error.message || 'Some dashboard data could not be loaded.';
      }).finally(function () {
        $scope.isLoading = false;
      });
    };

    function updateSummaryStats() {
      const total = $scope.tasks.length;
      const completed = $scope.tasks.filter(t => t.completed || t.status === 'Completed').length;
      $scope.summary.totalTasks = total;
      $scope.summary.completedTasks = completed;

      if ($scope.subjects.length > 0) {
        const sum = $scope.subjects.reduce((acc, s) => acc + (Number(s.attendance) || 0), 0);
        $scope.summary.overallAttendance = Math.round(sum / $scope.subjects.length);
      }
    }

    function formatStudyTime(mins) {
      mins = mins || 205;
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      $scope.summary.todayStudyFormatted = `${h}h ${m}m`;
    }

    // -------------------------------------------------------------
    // 3. TASK MANAGEMENT
    // -------------------------------------------------------------
    $scope.taskSearch = '';
    $scope.taskFilter = 'all'; // all, today, pending, completed, high
    $scope.activeTaskModal = false;
    $scope.editingTask = null;
    $scope.taskForm = {
      title: '',
      subject: 'Digital Image Processing',
      priority: 'Medium',
      dueDate: '',
      status: 'To Do'
    };

    $scope.openAddTaskModal = function () {
      $scope.editingTask = null;
      $scope.taskForm = {
        title: '',
        subject: $scope.subjects[0] ? $scope.subjects[0].name : 'General',
        priority: 'Medium',
        dueDate: new Date().toISOString().split('T')[0],
        status: 'To Do'
      };
      $scope.activeTaskModal = true;
    };

    $scope.openEditTaskModal = function (task) {
      $scope.editingTask = task;
      $scope.taskForm = angular.copy(task);
      $scope.activeTaskModal = true;
    };

    $scope.closeTaskModal = function () {
      $scope.activeTaskModal = false;
      $scope.editingTask = null;
    };

    $scope.saveTask = function () {
      if (!$scope.taskForm.title) return;

      if ($scope.editingTask) {
        // Update task
        DashboardDataService.saveTask($scope.taskForm, $scope.editingTask._id)
          .then(function (res) {
            const idx = $scope.tasks.findIndex(t => t._id === $scope.editingTask._id);
            if (idx !== -1) $scope.tasks[idx] = res.data;
            $scope.closeTaskModal();
            $scope.showToast('Task updated successfully');
            updateSummaryStats();
          });
      } else {
        // Create task
        DashboardDataService.saveTask($scope.taskForm)
          .then(function (res) {
            $scope.tasks.unshift(res.data);
            $scope.closeTaskModal();
            $scope.showToast('New task added');
            updateSummaryStats();
          });
      }
    };

    $scope.toggleTaskComplete = function (task) {
      const newStatus = task.completed ? 'Completed' : 'To Do';
      DashboardDataService.saveTask({
        completed: task.completed,
        status: newStatus
      }, task._id).then(function (res) {
        task.status = newStatus;
        updateSummaryStats();
        $scope.showToast(task.completed ? 'Task marked complete! 🎉' : 'Task marked to-do');
      });
    };

    $scope.deleteTask = function (taskId) {
      if (!confirm('Are you sure you want to delete this task?')) return;
      DashboardDataService.deleteTask(taskId).then(function () {
        $scope.tasks = $scope.tasks.filter(t => t._id !== taskId);
        updateSummaryStats();
        $scope.showToast('Task removed');
      });
    };

    $scope.filterTaskPredicate = function (task) {
      if ($scope.taskSearch) {
        const query = $scope.taskSearch.toLowerCase();
        const matchTitle = task.title && task.title.toLowerCase().includes(query);
        const matchSubject = task.subject && task.subject.toLowerCase().includes(query);
        if (!matchTitle && !matchSubject) return false;
      }

      if ($scope.taskFilter === 'completed') return task.completed || task.status === 'Completed';
      if ($scope.taskFilter === 'pending') return !task.completed && task.status !== 'Completed';
      if ($scope.taskFilter === 'high') return task.priority === 'High';
      if ($scope.taskFilter === 'today') {
        const todayStr = new Date().toISOString().split('T')[0];
        return task.dueDate === todayStr;
      }
      return true;
    };

    // -------------------------------------------------------------
    // 4. TIMETABLE MANAGEMENT
    // -------------------------------------------------------------
    $scope.selectedDay = 'Monday';
    $scope.weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    $scope.activeTimetableModal = false;
    $scope.timetableForm = {
      day: 'Monday',
      time: '09:00 AM - 10:00 AM',
      subject: 'Digital Image Processing',
      room: 'Room 301',
      isBreak: false
    };

    $scope.setDay = function (day) {
      $scope.selectedDay = day;
    };

    $scope.openAddTimetableModal = function () {
      $scope.timetableForm.day = $scope.selectedDay;
      $scope.activeTimetableModal = true;
    };

    $scope.closeTimetableModal = function () {
      $scope.activeTimetableModal = false;
    };

    $scope.saveTimetableEntry = function () {
      DashboardDataService.saveTimetable($scope.timetableForm).then(function (res) {
        $scope.timetable.push(res.data);
        $scope.closeTimetableModal();
        $scope.showToast('Class schedule entry saved');
      });
    };

    $scope.deleteTimetableEntry = function (id) {
      DashboardDataService.deleteTimetable(id).then(function () {
        $scope.timetable = $scope.timetable.filter(t => t._id !== id);
        $scope.showToast('Schedule entry removed');
      });
    };

    // Live Class Detection
    $scope.isCurrentClass = function (slot) {
      if (slot.isBreak) return false;
      const now = new Date();
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const todayName = dayNames[now.getDay()];
      if (slot.day !== todayName) return false;

      // Sample check if time matches current hour
      const curHour = now.getHours();
      if (slot.time.includes('09:00') && curHour === 9) return true;
      if (slot.time.includes('10:00') && curHour === 10) return true;
      if (slot.time.includes('11:30') && (curHour === 11 || curHour === 12)) return true;
      if (slot.time.includes('12:00') && curHour === 12) return true;
      return false;
    };

    // -------------------------------------------------------------
    // 5. INTERACTIVE CALENDAR
    // -------------------------------------------------------------
    $scope.calDate = new Date();
    $scope.calMonthName = '';
    $scope.calWeeks = [];
    $scope.selectedDateStr = null;
    $scope.dayEvents = [];
    $scope.activeEventModal = false;
    $scope.eventForm = {
      title: '',
      type: 'exam',
      date: new Date().toISOString().split('T')[0],
      time: '10:00 AM',
      subject: 'Digital Image Processing'
    };

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    $scope.buildCalendar = function () {
      const year = $scope.calDate.getFullYear();
      const month = $scope.calDate.getMonth();
      $scope.calMonthName = `${monthNames[month]} ${year}`;

      const firstDay = new Date(year, month, 1).getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const daysInPrevMonth = new Date(year, month, 0).getDate();

      const weeks = [];
      let currentWeek = [];

      // Prev month days
      for (let i = firstDay - 1; i >= 0; i--) {
        const d = daysInPrevMonth - i;
        currentWeek.push({
          num: d,
          isOther: true,
          dateStr: ''
        });
      }

      const todayStr = new Date().toISOString().split('T')[0];

      // Current month days
      for (let d = 1; d <= daysInMonth; d++) {
        const mStr = String(month + 1).padStart(2, '0');
        const dStr = String(d).padStart(2, '0');
        const fullDateStr = `${year}-${mStr}-${dStr}`;

        // Find events on this date
        const evts = $scope.events.filter(e => e.date === fullDateStr);
        // Find tasks due on this date
        const tsks = $scope.tasks.filter(t => t.dueDate === fullDateStr);

        currentWeek.push({
          num: d,
          isOther: false,
          dateStr: fullDateStr,
          isToday: fullDateStr === todayStr,
          events: evts,
          tasks: tsks
        });

        if (currentWeek.length === 7) {
          weeks.push(currentWeek);
          currentWeek = [];
        }
      }

      // Next month filler
      if (currentWeek.length > 0) {
        let nextD = 1;
        while (currentWeek.length < 7) {
          currentWeek.push({
            num: nextD++,
            isOther: true,
            dateStr: ''
          });
        }
        weeks.push(currentWeek);
      }

      $scope.calWeeks = weeks;
    };

    $scope.prevMonth = function () {
      $scope.calDate = new Date($scope.calDate.getFullYear(), $scope.calDate.getMonth() - 1, 1);
      $scope.buildCalendar();
    };

    $scope.nextMonth = function () {
      $scope.calDate = new Date($scope.calDate.getFullYear(), $scope.calDate.getMonth() + 1, 1);
      $scope.buildCalendar();
    };

    $scope.onSelectCalDay = function (cell) {
      if (cell.isOther || !cell.dateStr) return;
      $scope.selectedDateStr = cell.dateStr;
      $scope.dayEvents = cell.events || [];
    };

    $scope.openAddEventModal = function () {
      $scope.eventForm.date = $scope.selectedDateStr || new Date().toISOString().split('T')[0];
      $scope.activeEventModal = true;
    };

    $scope.closeEventModal = function () {
      $scope.activeEventModal = false;
    };

    $scope.saveEvent = function () {
      if (!$scope.eventForm.title || !$scope.eventForm.date) return;
      DashboardDataService.saveEvent($scope.eventForm).then(function (res) {
        $scope.events.push(res.data);
        $scope.buildCalendar();
        $scope.closeEventModal();
        $scope.showToast('Event added to calendar');
      });
    };

    $scope.deleteEvent = function (id) {
      DashboardDataService.deleteEvent(id).then(function () {
        $scope.events = $scope.events.filter(e => e._id !== id);
        $scope.buildCalendar();
        $scope.showToast('Event removed');
      });
    };

    // -------------------------------------------------------------
    // 6. SUBJECTS MANAGEMENT
    // -------------------------------------------------------------
    $scope.activeSubjectModal = false;
    $scope.editingSubject = null;
    $scope.subjectForm = {
      name: '',
      attendance: 85,
      studyProgress: 70,
      pendingAssignments: 1,
      upcomingExam: '15 Sept',
      color: '#6E8873'
    };

    $scope.openAddSubjectModal = function () {
      $scope.editingSubject = null;
      $scope.subjectForm = {
        name: '',
        attendance: 85,
        studyProgress: 60,
        pendingAssignments: 0,
        upcomingExam: 'TBA',
        color: '#6E8873'
      };
      $scope.activeSubjectModal = true;
    };

    $scope.openEditSubjectModal = function (subj) {
      $scope.editingSubject = subj;
      $scope.subjectForm = angular.copy(subj);
      $scope.activeSubjectModal = true;
    };

    $scope.closeSubjectModal = function () {
      $scope.activeSubjectModal = false;
      $scope.editingSubject = null;
    };

    $scope.saveSubject = function () {
      if (!$scope.subjectForm.name) return;

      if ($scope.editingSubject) {
        DashboardDataService.saveSubject($scope.subjectForm, $scope.editingSubject._id)
          .then(function (res) {
            const idx = $scope.subjects.findIndex(s => s._id === $scope.editingSubject._id);
            if (idx !== -1) $scope.subjects[idx] = res.data;
            $scope.closeSubjectModal();
            $scope.showToast('Subject updated');
            updateSummaryStats();
          });
      } else {
        DashboardDataService.saveSubject($scope.subjectForm).then(function (res) {
          $scope.subjects.push(res.data);
          $scope.closeSubjectModal();
          $scope.showToast('Subject added');
          updateSummaryStats();
        });
      }
    };

    $scope.adjustAttendance = function (subj, delta) {
      const newAtt = Math.min(100, Math.max(0, (subj.attendance || 0) + delta));
      DashboardDataService.saveSubject({ attendance: newAtt }, subj._id).then(function (res) {
        subj.attendance = newAtt;
        updateSummaryStats();
      });
    };

    $scope.deleteSubject = function (id) {
      if (!confirm('Are you sure you want to delete this subject?')) return;
      DashboardDataService.deleteSubject(id).then(function () {
        $scope.subjects = $scope.subjects.filter(s => s._id !== id);
        updateSummaryStats();
        $scope.showToast('Subject deleted');
      });
    };

    // -------------------------------------------------------------
    // 7. NOTES MANAGEMENT
    // -------------------------------------------------------------
    $scope.noteSearch = '';
    $scope.activeNoteModal = false;
    $scope.editingNote = null;
    $scope.noteForm = {
      title: '',
      content: '',
      subject: 'Digital Image Processing',
      isPinned: false
    };

    $scope.openAddNoteModal = function () {
      $scope.editingNote = null;
      $scope.noteForm = {
        title: '',
        content: '',
        subject: $scope.subjects[0] ? $scope.subjects[0].name : 'General',
        isPinned: false
      };
      $scope.activeNoteModal = true;
    };

    $scope.openEditNoteModal = function (note) {
      $scope.editingNote = note;
      $scope.noteForm = angular.copy(note);
      $scope.activeNoteModal = true;
    };

    $scope.closeNoteModal = function () {
      $scope.activeNoteModal = false;
      $scope.editingNote = null;
    };

    $scope.saveNote = function () {
      if (!$scope.noteForm.title) return;

      if ($scope.editingNote) {
        DashboardDataService.saveNote($scope.noteForm, $scope.editingNote._id)
          .then(function (res) {
            const idx = $scope.notes.findIndex(n => n._id === $scope.editingNote._id);
            if (idx !== -1) $scope.notes[idx] = res.data;
            $scope.closeNoteModal();
            $scope.showToast('Note updated');
          });
      } else {
        DashboardDataService.saveNote($scope.noteForm).then(function (res) {
          $scope.notes.unshift(res.data);
          $scope.closeNoteModal();
          $scope.showToast('Note saved');
        });
      }
    };

    $scope.togglePinNote = function (note) {
      const newPinned = !note.isPinned;
      DashboardDataService.saveNote({ isPinned: newPinned }, note._id).then(function (res) {
        note.isPinned = newPinned;
        // Sort notes
        $scope.notes.sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0));
        $scope.showToast(newPinned ? 'Note pinned to top' : 'Note unpinned');
      });
    };

    $scope.deleteNote = function (id) {
      if (!confirm('Are you sure you want to delete this note?')) return;
      DashboardDataService.deleteNote(id).then(function () {
        $scope.notes = $scope.notes.filter(n => n._id !== id);
        $scope.showToast('Note deleted');
      });
    };

    // -------------------------------------------------------------
    // 8. GOALS MANAGEMENT
    // -------------------------------------------------------------
    $scope.goalTypeFilter = 'all'; // all, daily, weekly, monthly
    $scope.activeGoalModal = false;
    $scope.editingGoal = null;
    $scope.goalForm = {
      title: '',
      type: 'weekly',
      progress: 50,
      deadline: 'End of week'
    };

    $scope.openAddGoalModal = function () {
      $scope.editingGoal = null;
      $scope.goalForm = {
        title: '',
        type: 'weekly',
        progress: 0,
        deadline: '15 September'
      };
      $scope.activeGoalModal = true;
    };

    $scope.closeGoalModal = function () {
      $scope.activeGoalModal = false;
      $scope.editingGoal = null;
    };

    $scope.saveGoal = function () {
      if (!$scope.goalForm.title) return;

      if ($scope.editingGoal) {
        DashboardDataService.saveGoal($scope.goalForm, $scope.editingGoal._id)
          .then(function (res) {
            const idx = $scope.goals.findIndex(g => g._id === $scope.editingGoal._id);
            if (idx !== -1) $scope.goals[idx] = res.data;
            $scope.closeGoalModal();
            $scope.showToast('Goal updated');
          });
      } else {
        DashboardDataService.saveGoal($scope.goalForm).then(function (res) {
          $scope.goals.push(res.data);
          $scope.closeGoalModal();
          $scope.showToast('Goal created');
        });
      }
    };

    $scope.adjustGoalProgress = function (goal, delta) {
      const newProgress = Math.min(100, Math.max(0, (goal.progress || 0) + delta));
      DashboardDataService.saveGoal({ progress: newProgress }, goal._id).then(function (res) {
        goal.progress = newProgress;
        if (newProgress === 100) {
          $scope.showToast('Goal Achieved! Outstanding work! 🎯');
        }
      });
    };

    $scope.deleteGoal = function (id) {
      DashboardDataService.deleteGoal(id).then(function () {
        $scope.goals = $scope.goals.filter(g => g._id !== id);
        $scope.showToast('Goal deleted');
      });
    };

    // -------------------------------------------------------------
    // 9. FOCUS MODE (POMODORO TIMER)
    // -------------------------------------------------------------
    $scope.focusDuration = 25 * 60; // default 25:00
    $scope.timerSeconds = 25 * 60;
    $scope.timerRunning = false;
    $scope.focusMode = 'focus'; // focus (25m), shortBreak (5m), longBreak (15m)
    $scope.focusSubject = 'Digital Image Processing';
    let timerPromise = null;

    $scope.setFocusMode = function (mode) {
      $scope.pauseTimer();
      $scope.focusMode = mode;
      if (mode === 'focus') {
        $scope.focusDuration = 25 * 60;
      } else if (mode === 'shortBreak') {
        $scope.focusDuration = 5 * 60;
      } else if (mode === 'longBreak') {
        $scope.focusDuration = 15 * 60;
      }
      $scope.timerSeconds = $scope.focusDuration;
    };

    $scope.startTimer = function () {
      if ($scope.timerRunning) return;
      $scope.timerRunning = true;

      timerPromise = $interval(function () {
        if ($scope.timerSeconds > 0) {
          $scope.timerSeconds--;
        } else {
          $scope.onTimerComplete();
        }
      }, 1000);
    };

    $scope.pauseTimer = function () {
      $scope.timerRunning = false;
      if (timerPromise) {
        $interval.cancel(timerPromise);
        timerPromise = null;
      }
    };

    $scope.resetTimer = function () {
      $scope.pauseTimer();
      $scope.timerSeconds = $scope.focusDuration;
    };

    $scope.getTimerDisplay = function () {
      const mins = Math.floor($scope.timerSeconds / 60);
      const secs = $scope.timerSeconds % 60;
      return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    };

    $scope.getTimerStrokeDashoffset = function () {
      const circumference = 2 * Math.PI * 115; // r=115
      const fraction = 1 - ($scope.timerSeconds / $scope.focusDuration);
      return circumference * fraction;
    };

    // Synthesize soft soothing chime using Web Audio API
    function playChimeSound() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3); // A5

        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 1.2);
      } catch (e) {
        // Fallback or muted
      }
    }

    $scope.onTimerComplete = function () {
      $scope.pauseTimer();
      playChimeSound();

      if ($scope.focusMode === 'focus') {
        const loggedMins = Math.round($scope.focusDuration / 60);
        DashboardDataService.addStudyTime(loggedMins).then(function (res) {
          $scope.showToast(`Focus session done! +${loggedMins} mins logged to study time.`);
          $scope.refreshAllData();
        }).catch(function (error) {
          $scope.showToast(error.message || 'Could not log study time.');
        });
      } else {
        $scope.showToast('Break finished! Ready to focus again?');
      }
      $scope.resetTimer();
    };

    // -------------------------------------------------------------
    // 10. AUTHENTICATION & PROFILE
    // -------------------------------------------------------------
    $scope.activeAuthModal = false;
    $scope.authMode = 'login'; // 'login' or 'register'
    $scope.authForm = {
      name: '',
      email: '',
      password: '',
      course: 'B.Tech Computer Engineering',
      semester: '6th Semester',
      college: 'Apex Institute of Technology'
    };

    $scope.openAuthModal = function (mode) {
      $scope.authMode = mode || 'login';
      $scope.authError = '';
      $scope.activeAuthModal = true;
    };

    $scope.closeAuthModal = function () {
      $scope.activeAuthModal = false;
    };

    $scope.submitAuth = function () {
      const email = String($scope.authForm.email || '').trim();
      const password = String($scope.authForm.password || '');
      if (!/^\S+@\S+\.\S+$/.test(email)) {
        $scope.authError = 'Enter a valid email address.';
        return;
      }
      if (password.length < 8) {
        $scope.authError = 'Password must be at least 8 characters.';
        return;
      }
      if ($scope.authMode === 'login') {
        DashboardDataService.login({
          email: email,
          password: password
        }).then(function (res) {
          $scope.currentUser = res.data.user;
          $scope.isAuthenticated = true;
          $scope.closeAuthModal();
          $scope.setSection('dashboard');
          $scope.showToast(`Welcome back, ${res.data.user.name}! 👋`);
        }).catch(function (err) {
          $scope.authError = err.message || 'Login error. Please try again.';
        });
      } else {
        if (!String($scope.authForm.name || '').trim()) {
          $scope.authError = 'Enter your name to create an account.';
          return;
        }
        DashboardDataService.register($scope.authForm)
          .then(function (res) {
            $scope.currentUser = res.data.user;
            $scope.isAuthenticated = true;
            $scope.closeAuthModal();
            $scope.setSection('dashboard');
            $scope.showToast('Account created successfully! 🎉');
          }).catch(function (err) {
            $scope.authError = err.message || 'Registration error. Please try again.';
          });
      }
    };

    $scope.useDemoUser = function () {
      $scope.currentUser = {
        name: 'Alex Morgan',
        email: 'alex.morgan@college.edu',
        course: 'B.Tech Computer Engineering',
        semester: '6th Semester',
        college: 'Apex Institute of Technology'
      };
      $scope.isAuthenticated = true;
      $scope.closeAuthModal();
      $scope.setSection('dashboard');
      $scope.showToast('Logged in as Demo Student: Alex Morgan');
    };

    $scope.useDemoCredentials = function () {
      $scope.authMode = 'login';
      $scope.authForm.email = 'alex.morgan@college.edu';
      $scope.authForm.password = 'password123';
      $scope.activeAuthModal = true;
    };

    // Clean up timer on scope destroy
    $scope.$on('$destroy', function () {
      $scope.pauseTimer();
    });

    // Initial load
    $scope.refreshAllData();
  }]);

})();
