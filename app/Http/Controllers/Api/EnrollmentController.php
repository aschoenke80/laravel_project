<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Student;
use Illuminate\Http\Request;

class EnrollmentController extends Controller
{
    public function store(Request $request, Course $course)
    {
        $data = $request->validate([
            'student_id' => 'required|integer|exists:students,id',
        ]);
        $student = Student::findOrFail($data['student_id']);
        // attach if not already
        if (! $course->students()->where('students.id', $student->id)->exists()) {
            $course->students()->attach($student->id);
        }
        return response()->json(['attached' => true]);
    }

    public function destroy(Course $course, Student $student)
    {
        $course->students()->detach($student->id);
        return response()->json(['detached' => true]);
    }
}
