'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add movedTo column
    await queryInterface.addColumn('Applications', 'movedTo', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
    // Add movedFrom column
    await queryInterface.addColumn('Applications', 'movedFrom', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove movedTo column
    await queryInterface.removeColumn('Applications', 'movedTo');
    // Remove movedFrom column
    await queryInterface.removeColumn('Applications', 'movedFrom');
  },
};
