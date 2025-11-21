// Response formatter
const responseFormatter = {
  success: (res, data, message = 'Success', statusCode = 200) => {
    return res.status(statusCode).json({
      success: true,
      data,
      message
    });
  },
  
  successWithPagination: (res, data, pagination, message = 'Success') => {
    return res.status(200).json({
      success: true,
      data,
      pagination,
      message
    });
  },
  
  error: (res, message = 'An error occurred', code = 'ERROR', statusCode = 400, details = null) => {
    return res.status(statusCode).json({
      success: false,
      error: {
        code,
        message,
        ...(details && { details })
      }
    });
  },
  
  notFound: (res, message = 'Resource not found') => {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message
      }
    });
  },
};

module.exports = responseFormatter;

