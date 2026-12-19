import {
  listStaffDirectory,
  loginUser,
  signupUser,
  updateOwnProfile,
} from '../services/auth.service.js';

export async function signupController(req, res, next) {
  try {
    const result = await signupUser(req.body);
    res.status(201).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function loginController(req, res, next) {
  try {
    const result = await loginUser(req.body);
    res.json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function meController(req, res) {
  res.json({ ok: true, user: req.user.toSafeObject() });
}

export async function updateProfileController(req, res, next) {
  try {
    const user = await updateOwnProfile(req.user._id, req.body);
    res.json({ ok: true, user });
  } catch (error) {
    next(error);
  }
}

export async function listStaffController(_req, res, next) {
  try {
    const staff = await listStaffDirectory();
    res.json({ ok: true, staff });
  } catch (error) {
    next(error);
  }
}
