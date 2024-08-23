'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add screenedBy column
    await queryInterface.addColumn('Applications', 'screenedBy', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove screenedBy column
    await queryInterface.removeColumn('Applications', 'screenedBy');
  },
};
