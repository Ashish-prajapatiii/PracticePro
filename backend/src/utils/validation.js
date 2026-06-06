import Joi from 'joi';

export const validateProduct = (data) => {
  const schema = Joi.object({
    name: Joi.string().min(3).max(200).required(),
    price: Joi.number().positive().precision(2).required(),
    stock: Joi.number().integer().min(0).required(),
  });
  return schema.validate(data);
};

export const validateOrder = (data) => {
  const schema = Joi.object({
    items: Joi.array()
      .min(1)
      .items(
        Joi.object({
          product_id: Joi.number().integer().positive().required(),
          quantity: Joi.number().integer().min(1).required(),
        }),
      )
      .required(),
  });
  return schema.validate(data);
};

export const validateSignup = (data) => {
  const schema = Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).max(100).required(),
  });
  return schema.validate(data);
};

export const validateLogin = (data) => {
  const schema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  });
  return schema.validate(data);
};
