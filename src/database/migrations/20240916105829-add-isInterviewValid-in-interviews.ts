'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add isInterviewValid column
    await queryInterface.addColumn('Interviews', 'isInterviewValid', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove isInterviewValid column
    await queryInterface.removeColumn('Interviews', 'isInterviewValid');
  },
};
