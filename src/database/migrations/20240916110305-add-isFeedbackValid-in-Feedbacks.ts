'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add isFeedbackValid column
    await queryInterface.addColumn('Feedbacks', 'isFeedbackValid', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove isFeedbackValid column
    await queryInterface.removeColumn('Feedbacks', 'isFeedbackValid');
  },
};
