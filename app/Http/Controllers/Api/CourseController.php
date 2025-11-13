<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Course;
use Illuminate\Http\Request;

class CourseController extends Controller
{
    public function index()
    {
        return response()->json(Course::withCount('students')->get());
    }

    public function show(Course $course)
    {
        return response()->json($course);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'title' => 'required|string|max:255',
            'weeks' => 'nullable|integer',
            'percent' => 'nullable|integer',
            'status' => 'nullable|string',
        ]);
        $course = Course::create($data);
        return response()->json($course, 201);
    }

    public function update(Request $request, Course $course)
    {
        $data = $request->validate([
            'title' => 'required|string|max:255',
            'weeks' => 'nullable|integer',
            'percent' => 'nullable|integer',
            'status' => 'nullable|string',
        ]);
        $course->update($data);
        return response()->json($course);
    }

    public function destroy(Course $course)
    {
        $course->delete();
        return response()->json(['deleted' => true]);
    }

    public function students(Course $course)
    {
        $students = $course->students()->get();
        return response()->json($students);
    }
}
